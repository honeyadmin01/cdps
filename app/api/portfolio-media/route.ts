import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const LEGACY_SUPABASE_PATH = /^[0-9a-f]{8}-[0-9a-f-]{27}\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/i;
const CPANEL_MEDIA_PATH = /^\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/i;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path") ?? "";
  if (!LEGACY_SUPABASE_PATH.test(path) && !CPANEL_MEDIA_PATH.test(path)) {
    return NextResponse.json({ error: "Lokasi foto tidak valid." }, { status: 400 });
  }
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await db.from("profiles").select("role,is_active,school_id").eq("id", user.id).maybeSingle();
  if (!profile?.is_active || !["admin", "guru", "orang_tua"].includes(profile.role)) {
    return NextResponse.json({ error: "Akses foto tidak aktif." }, { status: 403 });
  }

  const legacyMatch = LEGACY_SUPABASE_PATH.exec(path);
  const cpanelMatch = CPANEL_MEDIA_PATH.exec(path);
  const studentId = legacyMatch?.[3] ?? cpanelMatch?.[1] ?? "";
  if (!studentId) return NextResponse.json({ error: "Lokasi foto tidak valid." }, { status: 400 });
  if (profile.role === "orang_tua") {
    const { data: link } = await db.from("parent_student_links").select("school_id")
      .eq("parent_id", user.id).eq("student_id", studentId).maybeSingle();
    if (!link || (legacyMatch && link.school_id !== legacyMatch[1])) {
      return NextResponse.json({ error: "Anak tidak tertaut ke akun orang tua ini." }, { status: 404 });
    }
    const { data: portfolios } = await db.from("portfolios").select("media_urls")
      .eq("student_id", studentId).eq("school_id", link.school_id).limit(100);
    const attached = (portfolios ?? []).some((item) => Array.isArray(item.media_urls)
      && item.media_urls.some((entry: unknown) => entry === path
        || (entry && typeof entry === "object" && "path" in entry && (entry as { path: unknown }).path === path)
        || (entry && typeof entry === "object" && "url" in entry && (entry as { url: unknown }).url === path)));
    if (!attached) return NextResponse.json({ error: "Foto belum tertaut ke portofolio." }, { status: 404 });
  } else {
    const { data: student } = await db.from("students").select("id,school_id")
      .eq("id", studentId).maybeSingle();
    if (!student || (legacyMatch && student.school_id !== legacyMatch[1])) {
      return NextResponse.json({ error: "Siswa foto tidak ditemukan di sekolah ini." }, { status: 404 });
    }
  }

  if (LEGACY_SUPABASE_PATH.test(path)) {
    const { data, error } = await db.storage.from("cdps-portfolios").createSignedUrl(path, 60);
    if (error || !data) return NextResponse.json({ error: "Foto lama tidak dapat dibuka." }, { status: 404 });
    // Signed URL expires in 60s, so cache the redirect for less than that.
    return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, max-age=45" } });
  }

  const endpoint = process.env.CDPS_CPANEL_UPLOAD_URL;
  const token = process.env.CDPS_CPANEL_UPLOAD_TOKEN;
  if (!endpoint || !token) return NextResponse.json({ error: "Upload cPanel belum dikonfigurasi di Vercel." }, { status: 503 });
  const mediaUrl = new URL(endpoint);
  mediaUrl.searchParams.set("path", path);
  const file = await fetch(mediaUrl, { headers: { "X-CDPS-Token": token }, cache: "no-store" }).catch(() => null);
  if (!file?.ok) return NextResponse.json({ error: "Foto tidak dapat diambil dari cPanel." }, { status: 502 });
  const contentType = file.headers.get("Content-Type") ?? "image/jpeg";
  return new Response(await file.arrayBuffer(), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": "inline",
      // Paths are server-generated UUIDs (never reused), so the body is
      // immutable: let the browser reuse it instead of re-running auth + DB
      // checks on every page view.
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
