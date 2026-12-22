import { writableFields, kelasFields } from "@/utils/school-input";
import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";

export async function GET() {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { data } = await supabase.from("classes").select("*").eq("school_id", schoolId).order("nama");
    return NextResponse.json(data ?? []);
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}

export async function POST(req: Request) {
  try {
    const { supabase, schoolId, profile } = await getDashboardAuth();
    if (profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });
    const body = await req.json();
    if (!body.nama) return NextResponse.json({ error: "Nama kelas wajib diisi" }, { status: 400 });

    const { data, error } = await supabase.from("classes").insert({ school_id: schoolId, ...writableFields(body, kelasFields) }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}

export async function PUT(req: Request) {
  try {
    const { supabase, schoolId, profile } = await getDashboardAuth();
    if (profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });
    const body = await req.json();
    const { id } = body;
    if (!id) return NextResponse.json({ error: "ID kelas diperlukan" }, { status: 400 });

    // Verify the class belongs to this school
    const { data: existing } = await supabase
      .from("classes")
      .select("id")
      .eq("id", id)
      .eq("school_id", schoolId)
      .single();
    if (!existing) return NextResponse.json({ error: "Kelas tidak ditemukan" }, { status: 404 });

    const { error } = await supabase.from("classes").update(writableFields(body, kelasFields)).eq("id", id).eq("school_id", schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
