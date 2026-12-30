import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { AdminApiError, adminErrorResponse, isUuid } from "@/utils/admin-users";
import { listAdminAudit } from "@/utils/admin-data";
import { paginationHeaders, parsePagination } from "@/utils/pagination";

export async function GET(req: Request) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const { page, perPage, from, to } = parsePagination(searchParams, {
      defaultPerPage: 50,
      maxPerPage: 100,
    });

    const targetUserId = (searchParams.get("target_user_id") ?? "").trim();
    if (targetUserId && !isUuid(targetUserId)) {
      throw new AdminApiError(400, "Filter pengguna tidak valid.");
    }

    const action = (searchParams.get("action") ?? "").trim();
    if (action.length > 100) throw new AdminApiError(400, "Filter aksi tidak valid.");

    const admin = createAdminClient();
    const { entries, total } = await listAdminAudit(admin, {
      page,
      perPage,
      from,
      to,
      targetUserId: targetUserId || null,
      action: action || null,
    });

    return NextResponse.json(
      { entries, page, perPage, total },
      { headers: paginationHeaders(total, page, perPage) },
    );
  } catch (error) {
    return adminErrorResponse(error);
  }
}
