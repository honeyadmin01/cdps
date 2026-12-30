import type { SupabaseClient } from "@supabase/supabase-js";
import {
  enrichAuditEntries,
  flattenEmbedded,
  formatAdminUser,
  getPendingSchoolIds,
  sanitizeAdminSearchTerm,
  type AdminUserDto,
  type AdminUserRow,
  type UserListQuery,
} from "./admin-users";

type SchoolEmbed = {
  id?: string | null;
  name?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  subscriptions?:
    | { tier: string; status: string; expires_at: string | null }
    | { tier: string; status: string; expires_at: string | null }[]
    | null;
};

export type AdminUserDetail = AdminUserDto & {
  school:
    | (NonNullable<AdminUserDto["school"]> & {
        address: string | null;
        phone: string | null;
        email: string | null;
      })
    | null;
};

export type AdminUserDetailResult = {
  user: AdminUserDetail;
  parent_links: Record<string, unknown>[];
  audit: Record<string, unknown>[];
};

export async function listAdminUsers(
  admin: SupabaseClient,
  query: UserListQuery,
): Promise<{ users: AdminUserDto[]; total: number }> {
  let subscriptionSchoolIds: string[] | null = null;
  if (query.subscriptionStatus) {
    const { data: subscriptions, error: subscriptionError } = await admin
      .from("subscriptions")
      .select("school_id")
      .eq("status", query.subscriptionStatus);
    if (subscriptionError) throw subscriptionError;
    subscriptionSchoolIds = Array.from(
      new Set((subscriptions ?? []).map((row) => row.school_id as string)),
    );
    if (!subscriptionSchoolIds.length) return { users: [], total: 0 };
  }

  let builder = admin
    .from("profiles")
    .select(
      "id, nama, email, phone, role, is_active, school_id, created_at, updated_at, schools(name, subscriptions(tier, status, expires_at))",
      { count: "exact" },
    );

  if (query.q) {
    const pattern = `%${query.q}%`;
    builder = builder.or(`nama.ilike.${pattern},email.ilike.${pattern}`);
  }
  if (query.schoolId) builder = builder.eq("school_id", query.schoolId);
  if (query.role) builder = builder.eq("role", query.role);
  if (query.isActive !== null) builder = builder.eq("is_active", query.isActive);
  if (subscriptionSchoolIds) builder = builder.in("school_id", subscriptionSchoolIds);

  const { data, count, error } = await builder
    .order("created_at", { ascending: false })
    .range(query.from, query.to);
  if (error) throw error;

  const rows = (data ?? []) as AdminUserRow[];
  const pendingSchoolIds = await getPendingSchoolIds(
    admin,
    rows.map((row) => row.school_id).filter((id): id is string => Boolean(id)),
  );
  const users = rows.map((row) => formatAdminUser(row, pendingSchoolIds));
  return { users, total: count ?? users.length };
}

export async function getAdminUserDetail(
  admin: SupabaseClient,
  id: string,
): Promise<AdminUserDetailResult | null> {
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select(
      "id, nama, email, phone, role, is_active, school_id, created_at, updated_at, schools(id, name, address, phone, email, subscriptions(tier, status, expires_at))",
    )
    .eq("id", id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return null;

  const school = flattenEmbedded(profile.schools as SchoolEmbed | SchoolEmbed[] | null);

  const [linksResult, auditResult] = await Promise.all([
    admin
      .from("parent_student_links")
      .select("student_id, relationship, consented_at, created_at, students(nama, classes(nama))")
      .eq("parent_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("admin_audit_log")
      .select("*")
      .eq("target_user_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (linksResult.error) throw linksResult.error;
  if (auditResult.error) throw auditResult.error;

  const pendingSchoolIds = await getPendingSchoolIds(
    admin,
    profile.school_id ? [profile.school_id] : [],
  );
  const base = formatAdminUser(profile as AdminUserRow, pendingSchoolIds);
  const user: AdminUserDetail = {
    ...base,
    school: base.school
      ? {
          ...base.school,
          address: school?.address ?? null,
          phone: school?.phone ?? null,
          email: school?.email ?? null,
        }
      : null,
  };

  const audit = await enrichAuditEntries(
    admin,
    (auditResult.data ?? []) as Record<string, unknown>[],
  );

  return {
    user,
    parent_links: (linksResult.data ?? []) as Record<string, unknown>[],
    audit,
  };
}

export async function searchAdminSchools(
  admin: SupabaseClient,
  rawQuery?: string,
): Promise<{ id: string; name: string }[]> {
  const q = sanitizeAdminSearchTerm(rawQuery ?? "");
  let query = admin
    .from("schools")
    .select("id, name")
    .order("name", { ascending: true })
    .limit(1000);
  if (q) query = query.ilike("name", `%${q}%`);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as { id: string; name: string }[];
}

export type AdminAuditQuery = {
  page: number;
  perPage: number;
  from: number;
  to: number;
  targetUserId?: string | null;
  action?: string | null;
};

export async function listAdminAudit(
  admin: SupabaseClient,
  query: AdminAuditQuery,
): Promise<{ entries: Record<string, unknown>[]; total: number }> {
  let builder = admin.from("admin_audit_log").select("*", { count: "exact" });
  if (query.targetUserId) builder = builder.eq("target_user_id", query.targetUserId);
  if (query.action) builder = builder.eq("action", query.action);

  const { data, count, error } = await builder
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(query.from, query.to);
  if (error) throw error;

  const entries = await enrichAuditEntries(
    admin,
    (data ?? []) as Record<string, unknown>[],
  );
  return { entries, total: count ?? entries.length };
}

export type InternalAccessRow = {
  user_id: string;
  created_at: string | null;
  created_by: string | null;
  nama: string | null;
  email: string | null;
  role: string | null;
  is_active: boolean | null;
  is_self: boolean;
};

async function attachAccessProfiles(
  admin: SupabaseClient,
  rows: { user_id: string; created_at?: string | null; created_by?: string | null }[],
  actorId: string,
): Promise<InternalAccessRow[]> {
  const ids = rows.map((row) => row.user_id);
  const profiles = new Map<
    string,
    { nama: string | null; email: string | null; role: string | null; is_active: boolean | null }
  >();
  if (ids.length) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, nama, email, role, is_active")
      .in("id", ids);
    if (error) throw error;
    for (const profile of data ?? []) {
      profiles.set(profile.id as string, {
        nama: (profile.nama as string | null) ?? null,
        email: (profile.email as string | null) ?? null,
        role: (profile.role as string | null) ?? null,
        is_active: (profile.is_active as boolean | null) ?? null,
      });
    }
  }
  return rows.map((row) => {
    const profile = profiles.get(row.user_id);
    return {
      user_id: row.user_id,
      created_at: row.created_at ?? null,
      created_by: row.created_by ?? null,
      nama: profile?.nama ?? null,
      email: profile?.email ?? null,
      role: profile?.role ?? null,
      is_active: profile?.is_active ?? null,
      is_self: row.user_id === actorId,
    };
  });
}

export async function listPlatformAdmins(
  admin: SupabaseClient,
  actorId: string,
): Promise<InternalAccessRow[]> {
  const { data, error } = await admin
    .from("platform_admins")
    .select("user_id, created_at, created_by")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return attachAccessProfiles(
    admin,
    (data ?? []) as { user_id: string; created_at?: string | null; created_by?: string | null }[],
    actorId,
  );
}

export async function listBillingOperators(
  admin: SupabaseClient,
  actorId: string,
): Promise<InternalAccessRow[]> {
  const { data, error } = await admin.from("billing_operators").select("user_id");
  if (error) throw error;
  return attachAccessProfiles(
    admin,
    (data ?? []) as { user_id: string }[],
    actorId,
  );
}
