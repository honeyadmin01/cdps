import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { checkRateLimit, retryAfterSeconds } from "@/utils/rate-limit";

const STUDENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MEDIA_PATH = /^\d{4}-\d{2}-\d{2}\/([0-9a-f-]{36})\/([0-9a-f-]{36})\.jpg$/i;

function cpanelConfig() {
  const endpoint = process.env.CDPS_CPANEL_UPLOAD_URL;
  const token = process.env.CDPS_CPANEL_UPLOAD_TOKEN;
  if (!endpoint || !token) return null;
  return { endpoint, token };
}

export async function POST(request: Request) {
  const auth = await getDashboardAuth();
  if (!["admin", "guru"].includes(auth.profile.role)) return NextResponse.json({ error: "Hanya admin atau guru yang dapat mengunggah foto." }, { status: 403 });
  const config = cpanelConfig();
  if (!config) return NextResponse.json({ error: "Upload cPanel belum dikonfigurasi di Vercel." }, { status: 503 });

  const { allowed, retryAfterMs } = await checkRateLimit(`portfolio-upload:${auth.user.id}`, { windowMs: 10 * 60_000, max: 20 });
  if (!allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak unggahan. Coba lagi beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(retryAfterMs)) } },
    );
  }

  const incoming = await request.formData();
  const studentId = String(incoming.get("student_id") ?? "");
  const file = incoming.get("file");
  if (!STUDENT_ID.test(studentId) || !(file instanceof File)) return NextResponse.json({ error: "Data siswa atau foto tidak valid." }, { status: 400 });
  if (file.type !== "image/jpeg" || file.size === 0 || file.size > 1.5 * 1024 * 1024) {
    return NextResponse.json({ error: "Foto harus JPG hasil kompresi, maksimal 1,5 MB." }, { status: 400 });
  }

  const { data: student, error: studentError } = await auth.supabase.from("students")
    .select("id").eq("id", studentId).eq("school_id", auth.schoolId).maybeSingle();
  if (studentError || !student) return NextResponse.json({ error: "Siswa tidak ditemukan di sekolah ini." }, { status: 404 });

  const body = new FormData();
  body.set("student_id", studentId);
  body.set("file", file, "portfolio.jpg");
  let upstream: Response;
  try {
    upstream = await fetch(config.endpoint, { method: "POST", headers: { "X-CDPS-Token": config.token }, body, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "Server cPanel tidak dapat dijangkau." }, { status: 502 });
  }
  const result = await upstream.json().catch(() => null) as { path?: string; error?: string } | null;
  if (!upstream.ok || !result?.path) return NextResponse.json({ error: result?.error ?? "Upload ke cPanel gagal." }, { status: 502 });
  const match = MEDIA_PATH.exec(result.path);
  if (!match || match[1].toLowerCase() !== studentId.toLowerCase()) return NextResponse.json({ error: "Server cPanel mengembalikan lokasi file yang tidak valid." }, { status: 502 });
  return NextResponse.json({ path: result.path });
}

export async function DELETE(request: Request) {
  const auth = await getDashboardAuth();
  if (!["admin", "guru"].includes(auth.profile.role)) return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  const config = cpanelConfig();
  if (!config) return NextResponse.json({ error: "Upload cPanel belum dikonfigurasi di Vercel." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const path = typeof body.path === "string" ? body.path : "";
  const match = MEDIA_PATH.exec(path);
  if (!match) return NextResponse.json({ error: "Lokasi file tidak valid." }, { status: 400 });
  const studentId = match[1];
  const { data: student } = await auth.supabase.from("students").select("id")
    .eq("id", studentId).eq("school_id", auth.schoolId).maybeSingle();
  if (!student) return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  const { data: attached } = await auth.supabase.from("portfolios").select("id")
    .contains("media_urls", [path]).limit(1).maybeSingle();
  if (attached) return NextResponse.json({ error: "Foto sudah dipakai oleh portofolio." }, { status: 409 });

  const endpoint = new URL(config.endpoint);
  endpoint.searchParams.set("path", path);
  const upstream = await fetch(endpoint, { method: "DELETE", headers: { "X-CDPS-Token": config.token }, cache: "no-store" }).catch(() => null);
  if (!upstream?.ok) return NextResponse.json({ error: "Tidak dapat menghapus foto dari cPanel." }, { status: 502 });
  return NextResponse.json({ success: true });
}
