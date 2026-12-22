import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk kembali" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (typeof body?.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Nama sekolah wajib diisi" }, { status: 400 });
  }

  const { error } = await supabase.rpc("onboard_school", {
    school_name: body.name.trim(),
    school_address: typeof body.address === "string" ? body.address.trim() : null,
    school_phone: typeof body.phone === "string" ? body.phone.trim() : null,
  });
  if (error) {
    const forbidden = error.code === "42501";
    return NextResponse.json({ error: forbidden ? "Akses ditolak" : "Gagal membuat sekolah" }, {
      status: forbidden ? 403 : 500,
    });
  }
  return NextResponse.json({ success: true });
}
