import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";
import { paginationHeaders, parsePagination } from "@/utils/pagination";

export async function GET(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "laporan_triwulan")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const siswa_id = searchParams.get("siswa_id");
  const tahun = searchParams.get("tahun");
  const triwulan = searchParams.get("triwulan");
  const { page, perPage, from, to } = parsePagination(searchParams);

  let query = auth.supabase
    .from("quarterly_reports")
    .select("*, students(nama, nis)", { count: "exact" })
    .eq("school_id", auth.schoolId)
    .order("tahun", { ascending: false })
    .order("triwulan", { ascending: false });

  if (siswa_id) query = query.eq("student_id", siswa_id);
  if (tahun) query = query.eq("tahun", parseInt(tahun));
  if (triwulan) query = query.eq("triwulan", parseInt(triwulan));

  const { data, count, error } = await query.range(from, to);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data ?? [], { headers: paginationHeaders(count ?? data?.length ?? 0, page, perPage) });
}

export async function POST(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "laporan_triwulan")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { student_id, tahun, triwulan } = body;

  if (!student_id || !tahun || !triwulan) {
    return NextResponse.json({ error: "student_id, tahun, triwulan wajib diisi" }, { status: 400 });
  }


  // Hitung tanggal range
  const startMonth = (triwulan - 1) * 3;
  const startDate = `${tahun}-${String(startMonth + 1).padStart(2, "0")}-01`;
  const endMonth = startMonth + 3;
  const endDate = endMonth >= 12 ? `${parseInt(tahun) + 1}-01-01` : `${tahun}-${String(endMonth + 1).padStart(2, "0")}-01`;

  // Ambil daily reports dalam range
  const { data: reports } = await auth.supabase
    .from("daily_reports")
    .select("*")
    .eq("student_id", student_id)
    .eq("school_id", auth.schoolId)
    .gte("tanggal", startDate)
    .lt("tanggal", endDate);

  // Hitung statistik
  const totalHari = reports?.length ?? 0;
  const hadir = reports?.filter(r => r.kehadiran === "Hadir").length ?? 0;
  const tidakHadir = totalHari - hadir;

  // Hitung rata-rata aspek dari observasi
  const aspekData = {
    total_hari: totalHari,
    hari_hadir: hadir,
    hari_tidak_hadir: tidakHadir,
    persentase_kehadiran: totalHari > 0 ? Math.round((hadir / totalHari) * 100) : 0,
    mood_data: {
      senang: reports?.filter(r => r.mood_datang === "senang").length ?? 0,
      biasa: reports?.filter(r => r.mood_datang === "biasa").length ?? 0,
      sedih: reports?.filter(r => r.mood_datang === "sedih").length ?? 0,
      lesu: reports?.filter(r => r.mood_datang === "marah").length ?? 0,
    },
    ibadah_stats: reports?.flatMap(r => r.ibadah_checklist ?? []).reduce((acc: Record<string, number>, item: string) => {
      acc[item] = (acc[item] ?? 0) + 1;
      return acc;
    }, {}) ?? {},
  };

  // Generate ringkasan
  const siswaData = await auth.supabase.from("students").select("nama").eq("id", student_id).single();
  const namaSiswa = siswaData.data?.nama ?? "Siswa";
  const ringkasan = `Laporan triwulan ${triwulan} tahun ${tahun} untuk ${namaSiswa}. ` +
    `Kehadiran: ${hadir} dari ${totalHari} hari (${aspekData.persentase_kehadiran}%). ` +
    `Mood terbanyak: ${Object.entries(aspekData.mood_data).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "-"}.`;

  const { data, error } = await auth.supabase
    .from("quarterly_reports")
    .upsert({
      school_id: auth.schoolId,
      student_id,
      tahun,
      triwulan,
      judul: `Laporan Triwulan ${triwulan} - ${tahun}`,
      ringkasan,
      aspek_data: aspekData,
      status: "generated",
      created_by: auth.user.id,
    }, { onConflict: "student_id,tahun,triwulan" })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
