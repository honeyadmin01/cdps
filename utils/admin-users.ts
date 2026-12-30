import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AdminConfigError } from "./supabase/admin";
import { checkRateLimit, retryAfterSeconds } from "./rate-limit";
import { parsePagination, type Pagination } from "./pagination";

export class AdminApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "AdminApiError";
  }
}

export function adminErrorResponse(error: unknown): NextResponse {
  if (error instanceof AdminApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof AdminConfigError) {
    console.error("[admin-api] Konfigurasi layanan admin belum lengkap:", error.message);
    return NextResponse.json(
      { error: "Konfigurasi layanan admin belum lengkap. Hubungi pengelola sistem." },
      { status: 500 },
    );
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  console.error("[admin-api] Unhandled error:", error);
  return NextResponse.json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
}

type RpcError = { code?: string | null; message?: string | null };

/** Translate errors raised by admin RPCs into safe HTTP errors. */
export function mapAdminRpcError(error: RpcError): AdminApiError {
  switch (error.code) {
    case "42501":
      return new AdminApiError(403, "Akses ditolak.");
    case "P0002":
      return new AdminApiError(404, error.message || "Data tidak ditemukan.");
    case "23505":
      return new AdminApiError(409, error.message || "Data sudah terdaftar.");
    case "P5003":
      return new AdminApiError(409, error.message || "Operasi tidak diizinkan.");
    case "22023":
      return new AdminApiError(400, error.message || "Data tidak valid.");
    default:
      console.error("[admin-api] RPC error:", error);
      return new AdminApiError(500, "Operasi gagal diproses.");
  }
}

export async function enforceAdminRateLimit(
  actorId: string,
  scope: string,
  max = 30,
): Promise<NextResponse | null> {
  const { allowed, retryAfterMs } = await checkRateLimit(`admin:${scope}:${actorId}`, {
    windowMs: 60_000,
    max,
  });
  if (allowed) return null;
  return NextResponse.json(
    { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds(retryAfterMs)) },
    },
  );
}

export const USER_ROLES = ["admin", "guru", "orang_tua", "admin_website"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SUBSCRIPTION_STATUSES = ["trial", "active", "expired", "cancelled"] as const;
export type AdminSubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

export function isSubscriptionStatus(value: string): value is AdminSubscriptionStatus {
  return (SUBSCRIPTION_STATUSES as readonly string[]).includes(value);
}

export function sanitizeAdminSearchTerm(value: string): string {
  return value
    .replace(/[%_,()*\\"':]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export type UserListQuery = Pagination & {
  q: string | null;
  schoolId: string | null;
  role: UserRole | null;
  isActive: boolean | null;
  subscriptionStatus: AdminSubscriptionStatus | null;
};

export function parseUserListQuery(searchParams: URLSearchParams): UserListQuery {
  const rawQ = (searchParams.get("q") ?? "").trim();
  if (rawQ.length > 100) {
    throw new AdminApiError(400, "Kata pencarian terlalu panjang.");
  }

  const school = (searchParams.get("school") ?? "").trim();
  if (school && !isUuid(school)) {
    throw new AdminApiError(400, "Filter sekolah tidak valid.");
  }

  const roleRaw = (searchParams.get("role") ?? "").trim();
  let role: UserRole | null = null;
  if (roleRaw) {
    if (!isUserRole(roleRaw)) throw new AdminApiError(400, "Filter peran tidak valid.");
    role = roleRaw;
  }

  const status = (searchParams.get("status") ?? "").trim().toLowerCase();
  let isActive: boolean | null = null;
  if (status === "active" || status === "aktif") isActive = true;
  else if (status === "inactive" || status === "nonaktif") isActive = false;
  else if (status) throw new AdminApiError(400, "Filter status tidak valid.");

  const subscriptionRaw = (
    searchParams.get("subscription_status") ??
    searchParams.get("subscription") ??
    ""
  ).trim();
  let subscriptionStatus: AdminSubscriptionStatus | null = null;
  if (subscriptionRaw) {
    if (!isSubscriptionStatus(subscriptionRaw)) {
      throw new AdminApiError(400, "Filter status langganan tidak valid.");
    }
    subscriptionStatus = subscriptionRaw;
  }

  const pagination = parsePagination(searchParams, { defaultPerPage: 25, maxPerPage: 100 });

  return {
    ...pagination,
    q: sanitizeAdminSearchTerm(rawQ) || null,
    schoolId: school || null,
    role,
    isActive,
    subscriptionStatus,
  };
}

export type UserAction =
  | { action: "activate" }
  | { action: "deactivate" }
  | { action: "send_password_reset" }
  | { action: "update_profile"; nama?: string; phone?: string | null };

export function parseUserAction(body: unknown): UserAction {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AdminApiError(400, "Format data tidak valid.");
  }
  const value = body as Record<string, unknown>;

  if (value.action === "activate" || value.action === "deactivate" || value.action === "send_password_reset") {
    return { action: value.action };
  }

  if (value.action === "update_profile") {
    const updates: { nama?: string; phone?: string | null } = {};

    if ("nama" in value && value.nama !== undefined) {
      if (typeof value.nama !== "string") {
        throw new AdminApiError(400, "Nama pengguna tidak valid.");
      }
      const nama = value.nama.trim().replace(/\s+/g, " ");
      if (!nama) throw new AdminApiError(400, "Nama pengguna wajib diisi.");
      if (nama.length > 120) throw new AdminApiError(400, "Nama pengguna maksimal 120 karakter.");
      updates.nama = nama;
    }

    if ("phone" in value && value.phone !== undefined) {
      if (value.phone === null) {
        updates.phone = null;
      } else if (typeof value.phone === "string") {
        const phone = value.phone.trim();
        if (!phone) {
          updates.phone = null;
        } else {
          if (phone.length > 30) throw new AdminApiError(400, "Nomor telepon maksimal 30 karakter.");
          if (!/^[0-9+().\-\s]+$/.test(phone)) {
            throw new AdminApiError(400, "Nomor telepon tidak valid.");
          }
          updates.phone = phone;
        }
      } else {
        throw new AdminApiError(400, "Nomor telepon tidak valid.");
      }
    }

    if (!("nama" in updates) && !("phone" in updates)) {
      throw new AdminApiError(400, "Isi nama atau nomor telepon yang ingin diubah.");
    }

    return { action: "update_profile", ...updates };
  }

  throw new AdminApiError(400, "Aksi admin tidak dikenali.");
}

export type AdminAuditEntry = {
  actor_id: string;
  action: string;
  target_user_id?: string | null;
  target_school_id?: string | null;
  details?: Record<string, unknown>;
};

export async function logAdminAudit(
  admin: SupabaseClient,
  entry: AdminAuditEntry,
): Promise<void> {
  const { error } = await admin.from("admin_audit_log").insert({
    actor_id: entry.actor_id,
    action: entry.action,
    target_user_id: entry.target_user_id ?? null,
    target_school_id: entry.target_school_id ?? null,
    details: entry.details ?? {},
  });
  if (error) throw error;
}

export function flattenEmbedded<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function getPendingSchoolIds(
  admin: SupabaseClient,
  schoolIds: string[],
): Promise<Set<string>> {
  const uniqueIds = Array.from(new Set(schoolIds.filter(Boolean)));
  if (!uniqueIds.length) return new Set();

  const { data, error } = await admin
    .from("pro_requests")
    .select("school_id")
    .eq("status", "pending")
    .in("school_id", uniqueIds);
  if (error) throw error;

  return new Set((data ?? []).map((row) => row.school_id as string));
}

type ProfileBrief = { id: string; nama: string | null; email: string | null };

export async function enrichAuditEntries(
  admin: SupabaseClient,
  rows: Record<string, unknown>[],
): Promise<Record<string, unknown>[]> {
  const ids = new Set<string>();
  for (const row of rows) {
    if (typeof row.actor_id === "string") ids.add(row.actor_id);
    if (typeof row.target_user_id === "string") ids.add(row.target_user_id);
  }

  const profiles = new Map<string, ProfileBrief>();
  if (ids.size) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, nama, email")
      .in("id", Array.from(ids));
    if (error) throw error;
    for (const profile of (data ?? []) as ProfileBrief[]) profiles.set(profile.id, profile);
  }

  return rows.map((row) => {
    const actorId = typeof row.actor_id === "string" ? row.actor_id : null;
    const targetId = typeof row.target_user_id === "string" ? row.target_user_id : null;
    const actor = actorId ? profiles.get(actorId) : null;
    const target = targetId ? profiles.get(targetId) : null;
    return {
      ...row,
      actor_nama: actor?.nama ?? null,
      actor_email: actor?.email ?? null,
      target_nama: target?.nama ?? null,
      target_email: target?.email ?? null,
    };
  });
}

export type AdminUserDto = {
  id: string;
  nama: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  school_id: string | null;
  created_at: string;
  updated_at: string;
  school: {
    id: string;
    name: string;
    subscription: {
      tier: string;
      status: string;
      expires_at: string | null;
    } | null;
  } | null;
  pending_request: boolean;
};

export type AdminUserRow = {
  id: string;
  nama: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  school_id: string | null;
  created_at: string;
  updated_at: string;
  schools?:
    | {
        name: string;
        subscriptions?:
          | { tier: string; status: string; expires_at: string | null }
          | { tier: string; status: string; expires_at: string | null }[]
          | null;
      }
    | {
        name: string;
        subscriptions?:
          | { tier: string; status: string; expires_at: string | null }
          | { tier: string; status: string; expires_at: string | null }[]
          | null;
      }[]
    | null;
};

export function formatAdminUser(row: AdminUserRow, pendingSchoolIds: Set<string>): AdminUserDto {
  const school = flattenEmbedded(row.schools);
  const subscription = flattenEmbedded(school?.subscriptions);
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    phone: row.phone,
    role: row.role,
    is_active: row.is_active,
    school_id: row.school_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    school: school
      ? {
          id: row.school_id ?? "",
          name: school.name,
          subscription: subscription
            ? {
                tier: subscription.tier,
                status: subscription.status,
                expires_at: subscription.expires_at,
              }
            : null,
        }
      : null,
    pending_request: row.school_id ? pendingSchoolIds.has(row.school_id) : false,
  };
}
