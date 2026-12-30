import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { AdminApiError, adminErrorResponse } from "@/utils/admin-users";
import { searchAdminSchools } from "@/utils/admin-data";

export async function GET(req: Request) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const rawQ = (new URL(req.url).searchParams.get("q") ?? "").trim();
    if (rawQ.length > 100) throw new AdminApiError(400, "Kata pencarian terlalu panjang.");

    const admin = createAdminClient();
    const schools = await searchAdminSchools(admin, rawQ);
    return NextResponse.json({ schools });
  } catch (error) {
    return adminErrorResponse(error);
  }
}
