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
  const { data: profile } = await db.from("profiles").select("role,is_active").eq("id", user.id).maybeSingle();
  if (!profile?.is_active || !["admin", "guru", "orang_tua"].includes(profile.role)) {
    return NextResponse.json({ error: "Akses foto tidak aktif." }, { status: 403 });
  }
  const { data: portfolio } = await db.from("portfolios").select("id")
    .contains("media_urls", [path]).limit(1).maybeSingle();
  if (!portfolio) return NextResponse.json({ error: "Foto tidak ditemukan atau akses sudah dicabut." }, { status: 404 });

  if (LEGACY_SUPABASE_PATH.test(path)) {
    const { data, error } = await db.storage.from("cdps-portfolios").createSignedUrl(path, 60);
    if (error || !data) return NextResponse.json({ error: "Foto lama tidak dapat dibuka." }, { status: 404 });
    return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store" } });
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
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
