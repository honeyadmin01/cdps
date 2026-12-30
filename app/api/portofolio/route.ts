import { writableFields, portofolioFields } from "@/utils/school-input";
import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { signedCpanelMediaUrl } from "@/utils/cpanel-media";
import { apiErrorResponse } from "@/utils/api-error";
import { paginationHeaders, parsePagination } from "@/utils/pagination";

export async function GET(req: Request) {
  try {
    const { supabase, schoolId } = await getDashboardAuth();
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("siswa_id");
    const dateFrom = searchParams.get("from");
    const dateTo = searchParams.get("to");
    const { page, perPage, from, to } = parsePagination(searchParams);

    let query = supabase.from("portfolios").select("*, students!inner(nama, nis)", { count: "exact" }).eq("school_id", schoolId).order("tanggal", { ascending: false }).range(from, to);
    if (studentId) query = query.eq("student_id", studentId);
    if (dateFrom) query = query.gte("tanggal", dateFrom);
    if (dateTo) query = query.lte("tanggal", dateTo);

    const { data, count, error } = await query;
    if (error) return NextResponse.json({ error: "Gagal memuat portofolio." }, { status: 500 });
    const portfolios = await Promise.all((data ?? []).map(async (item) => {
      const media = await Promise.all((Array.isArray(item.media_urls) ? item.media_urls : []).map(async (entry: unknown) => {
        const value = typeof entry === "string" ? entry : entry && typeof entry === "object" && "url" in entry
          ? String((entry as { url: unknown }).url) : "";
        if (!value) return null;
        if (/^https?:\/\//i.test(value)) return value;
        const cpanelUrl = signedCpanelMediaUrl(value);
        if (cpanelUrl) return cpanelUrl;
        return `/api/portfolio-media?path=${encodeURIComponent(value)}`;
      }));
      return { ...item, media_urls: media.filter(Boolean) };
    }));
    return NextResponse.json(portfolios, { headers: paginationHeaders(count ?? data?.length ?? 0, page, perPage) });
  } catch (error) { return apiErrorResponse(error); }
}

export async function POST(req: Request) {
  try {
    const { supabase, schoolId, user } = await getDashboardAuth();
    const body = await req.json();
    if (!body.student_id || !body.tanggal) return NextResponse.json({ error: "Siswa dan tanggal wajib" }, { status: 400 });

    const { data, error } = await supabase.from("portfolios").insert({
      school_id: schoolId,
      ...writableFields(body, portofolioFields),
      created_by: user.id,
    }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch (error) { return apiErrorResponse(error); }
}
