import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  AdminApiError,
  adminErrorResponse,
  enforceAdminRateLimit,
  isUuid,
  mapAdminRpcError,
} from "@/utils/admin-users";
import { listBillingOperators } from "@/utils/admin-data";

export async function GET() {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const admin = createAdminClient();
    const operators = await listBillingOperators(admin, auth.user.id);
    return NextResponse.json({ operators });
  } catch (error) {
    return adminErrorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const limited = await enforceAdminRateLimit(auth.user.id, "access-mutation");
    if (limited) return limited;

    const body = await req.json().catch(() => null);
    const userId = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).user_id : null;
    if (!isUuid(userId)) throw new AdminApiError(400, "Pilih akun pengguna yang valid.");

    const { error } = await auth.supabase.rpc("add_billing_operator", { p_user_id: userId });
    if (error) throw mapAdminRpcError(error);

    return NextResponse.json({ success: true });
  } catch (error) {
    return adminErrorResponse(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const limited = await enforceAdminRateLimit(auth.user.id, "access-mutation");
    if (limited) return limited;

    let userId: unknown = new URL(req.url).searchParams.get("user_id");
    if (!userId) {
      const body = await req.json().catch(() => null);
      userId = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).user_id : null;
    }
    if (!isUuid(userId)) throw new AdminApiError(400, "ID pengguna tidak valid.");

    const { error } = await auth.supabase.rpc("remove_billing_operator", { p_user_id: userId });
    if (error) throw mapAdminRpcError(error);

    return NextResponse.json({ success: true });
  } catch (error) {
    return adminErrorResponse(error);
  }
}
