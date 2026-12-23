import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";

export async function GET() {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { data, error } = await supabase.from("profiles").select("id, nama, email, role, is_active, phone")
      .eq("school_id", schoolId).eq("role", "guru").order("nama");
    if (error) return NextResponse.json({ error: "Gagal memuat data guru." }, { status: 500 });
    return NextResponse.json(data ?? []);
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}

export async function POST(req: Request) {
  try {
    const auth = await getDashboardAuth();
    if (auth.profile.role !== "admin") return NextResponse.json({ error: "Hanya admin sekolah yang dapat mengundang guru." }, { status: 403 });
    const body = await req.json().catch(() => null);
    if (typeof body?.nama !== "string" || !body.nama.trim() || typeof body?.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return NextResponse.json({ error: "Isi nama dan alamat email guru yang valid." }, { status: 400 });
    }
    const { data, error } = await auth.supabase.rpc("create_teacher_invitation", {
      teacher_name: body.nama.trim(),
      teacher_email: body.email.trim().toLowerCase(),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: error.code === "P5002" ? 409 : 400 });
    const invitation = data?.[0];
    if (!invitation) return NextResponse.json({ error: "Undangan guru tidak berhasil dibuat." }, { status: 500 });
    const url = new URL("/guru/daftar", req.url);
    url.searchParams.set("token", invitation.invite_token);
    return NextResponse.json({ id: invitation.invitation_id, url: url.toString() });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
