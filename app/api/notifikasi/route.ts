import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";
import { apiErrorResponse } from "@/utils/api-error";
import { paginationHeaders, parsePagination } from "@/utils/pagination";

export async function GET(req: Request) {
  try {
    const auth = await getDashboardAuth();
    if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!hasFeature(auth.subscription, "notifikasi_wa")) {
      return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const { page, perPage, from, to } = parsePagination(searchParams);

    const { data, count, error } = await auth.supabase
      .from("notifications")
      .select("*, students(nama)", { count: "exact" })
      .eq("school_id", auth.schoolId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json(data ?? [], { headers: paginationHeaders(count ?? data?.length ?? 0, page, perPage) });
  } catch (error) { return apiErrorResponse(error); }
}

export async function POST(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "notifikasi_wa")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { student_id, tipe, judul, pesan, target_wa } = body;

  if (!judul || !pesan) {
    return NextResponse.json({ error: "judul dan pesan wajib diisi" }, { status: 400 });
  }


  // Insert notifikasi
  const { data, error } = await auth.supabase
    .from("notifications")
    .insert({
      school_id: auth.schoolId,
      student_id: student_id || null,
      tipe: tipe || "info",
      judul,
      pesan,
      target_wa: target_wa || null,
      status: "pending",
      created_by: auth.user.id,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
