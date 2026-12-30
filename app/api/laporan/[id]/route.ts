import { writableFields, laporanFields } from "@/utils/school-input";
import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { apiErrorResponse } from "@/utils/api-error";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { id } = await params;

    // Verify the daily report belongs to this school
    const { data: existing } = await supabase
      .from("daily_reports")
      .select("id")
      .eq("id", id)
      .eq("school_id", schoolId)
      .single();
    if (!existing) return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });

    const body = await req.json();
    const { error } = await supabase.from("daily_reports").update(writableFields(body, laporanFields)).eq("id", id).eq("school_id", schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (error) { return apiErrorResponse(error); }
}
