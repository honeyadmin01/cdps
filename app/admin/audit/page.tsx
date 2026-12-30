import { getPlatformAdminPageAuth } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { isUuid } from "@/utils/admin-users";
import { listAdminAudit } from "@/utils/admin-data";
import { parsePagination } from "@/utils/pagination";
import { AUDIT_ACTION_OPTIONS } from "@/components/admin/format";
import AuditLogClient from "@/components/admin/AuditLogClient";
import type { AdminAuditEntry } from "@/components/admin/types";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toSearchParams(raw: Record<string, string | string[] | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && typeof value[0] === "string") params.set(key, value[0]);
  }
  return params;
}

export default async function AdminAuditPage({ searchParams }: PageProps) {
  await getPlatformAdminPageAuth();

  const raw = toSearchParams(await searchParams);
  let pagination;
  try {
    pagination = parsePagination(raw, { defaultPerPage: 50, maxPerPage: 100 });
  } catch {
    pagination = parsePagination(new URLSearchParams(), {
      defaultPerPage: 50,
      maxPerPage: 100,
    });
  }

  const actionRaw = (raw.get("action") ?? "").trim();
  const action = AUDIT_ACTION_OPTIONS.some((option) => option.value === actionRaw)
    ? actionRaw
    : "";
  const targetRaw = (raw.get("target_user_id") ?? "").trim();
  const targetUserId = isUuid(targetRaw) ? targetRaw : "";

  const admin = createAdminClient();
  const [{ entries, total }, targetResult] = await Promise.all([
    listAdminAudit(admin, {
      ...pagination,
      action: action || null,
      targetUserId: targetUserId || null,
    }),
    targetUserId
      ? admin.from("profiles").select("id, nama, email").eq("id", targetUserId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (targetResult.error) throw targetResult.error;

  const targetUser = targetUserId
    ? {
        id: targetUserId,
        nama: targetResult.data
          ? ((targetResult.data.nama as string | null) ?? null)
          : "Pengguna tidak ditemukan",
        email: targetResult.data ? ((targetResult.data.email as string | null) ?? null) : null,
      }
    : null;

  return (
    <AuditLogClient
      initialEntries={entries as unknown as AdminAuditEntry[]}
      initialTotal={total}
      initialPage={pagination.page}
      initialPerPage={pagination.perPage}
      initialAction={action}
      initialTargetUser={targetUser}
    />
  );
}
