import { NextResponse } from "next/server";
import { getDashboardAuth, createAdminClient } from "@/utils/dashboard-auth";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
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
    const admin = createAdminClient();
    const { error } = await admin.from("students").update(body).eq("id", id).eq("school_id", schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { id } = await params;

    // Verify the student belongs to this school
    const { data: existing } = await supabase
      .from("students")
      .select("id")
      .eq("id", id)
      .eq("school_id", schoolId)
      .single();
    if (!existing) return NextResponse.json({ error: "Siswa tidak ditemukan" }, { status: 404 });

    const admin = createAdminClient();
    const { error } = await admin.from("students").delete().eq("id", id).eq("school_id", schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
