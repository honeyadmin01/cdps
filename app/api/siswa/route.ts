import { writableFields, siswaFields } from "@/utils/school-input";
import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { apiErrorResponse } from "@/utils/api-error";
import { paginationHeaders, parsePagination } from "@/utils/pagination";

export async function GET(req: Request) {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { searchParams } = new URL(req.url);
    const { page, perPage, from, to } = parsePagination(searchParams);

    const { data, count, error } = await supabase
      .from("students")
      .select("*, classes(nama)", { count: "exact" })
      .eq("school_id", schoolId)
      .order("nama")
      .range(from, to);
    if (error) return NextResponse.json({ error: "Gagal memuat siswa." }, { status: 500 });
    return NextResponse.json(data ?? [], { headers: paginationHeaders(count ?? data?.length ?? 0, page, perPage) });
  } catch (error) { return apiErrorResponse(error); }
}

export async function POST(req: Request) {
  try {
    const { supabase, schoolId, profile } = await getDashboardAuth();
    if (profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });
    const body = await req.json();
    if (!body.nama) return NextResponse.json({ error: "Nama siswa wajib diisi" }, { status: 400 });

    const { data, error } = await supabase.from("students").insert({ school_id: schoolId, ...writableFields(body, siswaFields), created_at: new Date().toISOString() }).select().single();
    if (error?.code === "P5001") return NextResponse.json({ error: error.message }, { status: 409 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch (error) { return apiErrorResponse(error); }
}
