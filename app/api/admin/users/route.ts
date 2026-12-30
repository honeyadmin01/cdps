import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { adminErrorResponse, parseUserListQuery } from "@/utils/admin-users";
import { listAdminUsers } from "@/utils/admin-data";
import { paginationHeaders } from "@/utils/pagination";

export async function GET(req: Request) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const query = parseUserListQuery(new URL(req.url).searchParams);
    const admin = createAdminClient();
    const { users, total } = await listAdminUsers(admin, query);

    return NextResponse.json(
      { users, page: query.page, perPage: query.perPage, total },
      { headers: paginationHeaders(total, query.page, query.perPage) },
    );
  } catch (error) {
    return adminErrorResponse(error);
  }
}
