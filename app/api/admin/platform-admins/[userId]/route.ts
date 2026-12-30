import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/utils/admin-auth";
import {
  AdminApiError,
  adminErrorResponse,
  enforceAdminRateLimit,
  isUuid,
  mapAdminRpcError,
} from "@/utils/admin-users";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const { userId } = await params;
    if (!isUuid(userId)) throw new AdminApiError(400, "ID pengguna tidak valid.");

    const limited = await enforceAdminRateLimit(auth.user.id, "access-mutation");
    if (limited) return limited;

    const { error } = await auth.supabase.rpc("remove_platform_admin", { p_user_id: userId });
    if (error) throw mapAdminRpcError(error);

    return NextResponse.json({ success: true });
  } catch (error) {
    return adminErrorResponse(error);
  }
}
