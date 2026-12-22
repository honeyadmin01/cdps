import { writableFields, siswaFields } from "@/utils/school-input";
import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, schoolId, profile } = await getDashboardAuth();
    if (profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });
    const { id } = await params;

    // Verify the student belongs to this school
    const { data: existing } = await supabase
      .from("students")
      .select("id")
      .eq("id", id)
      .eq("school_id", schoolId)
      .single();
    if (!existing) return NextResponse.json({ error: "Siswa tidak ditemukan" }, { status: 404 });

    const body = await req.json();
    const { error } = await supabase.from("students").update(writableFields(body, siswaFields)).eq("id", id).eq("school_id", schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, schoolId, profile } = await getDashboardAuth();
    if (profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });
    const { id } = await params;

    // Verify the student belongs to this school
    const { data: existing } = await supabase
      .from("students")
      .select("id")
      .eq("id", id)
      .eq("school_id", schoolId)
      .single();
    if (!existing) return NextResponse.json({ error: "Siswa tidak ditemukan" }, { status: 404 });

    const { error } = await supabase.from("students").delete().eq("id", id).eq("school_id", schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
