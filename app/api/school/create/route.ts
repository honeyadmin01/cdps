import { NextResponse } from "next/server";
import { getDashboardAuth, createAdminClient } from "@/utils/dashboard-auth";

export async function POST(req: Request) {
  try {
    const { user } = await getDashboardAuth();
    const { name, address, phone } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Nama sekolah wajib diisi" }, { status: 400 });
    }

    const admin = createAdminClient();

    const { data: school, error: schoolError } = await admin
      .from("schools")
      .insert({ name, address, phone })
      .select()
      .single();

    if (schoolError || !school) {
      return NextResponse.json({ error: schoolError?.message || "Gagal membuat sekolah" }, { status: 500 });
    }

    const { error: profileError } = await admin
      .from("profiles")
      .upsert({
        id: user.id,
        school_id: school.id,
        nama: user.user_metadata?.nama ?? user.email ?? "",
        email: user.email ?? "",
        role: user.user_metadata?.role ?? "admin",
        is_active: true,
      }, { onConflict: "id" });

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
