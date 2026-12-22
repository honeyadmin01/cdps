import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";

export async function GET() {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { data } = await supabase.from("profiles").select("id, nama, email, role, is_active, phone").eq("school_id", schoolId).order("nama");
    return NextResponse.json(data ?? []);
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
