import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, retryAfterSeconds } from "@/utils/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const { allowed, retryAfterMs } = await checkRateLimit(`teacher-register:${ip}`);
  if (!allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(retryAfterMs)) } },
    );
  }
  try {
    const body = await req.json();
    if (typeof body.nama !== "string" || !body.nama.trim() || typeof body.email !== "string"
      || typeof body.password !== "string" || body.password.length < 8 || typeof body.token !== "string" || body.token.length < 32) {
      return NextResponse.json({ error: "Lengkapi nama, email, dan password minimal 8 karakter." }, { status: 400 });
    }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return NextResponse.json({ error: "Konfigurasi belum lengkap." }, { status: 500 });
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const redirect = new URL("/auth/confirm", new URL(req.url).origin);
    redirect.searchParams.set("next", "/guru/claim");
    redirect.searchParams.set("invite", body.token);
    const { data, error } = await supabase.auth.signUp({
      email: body.email.trim().toLowerCase(),
      password: body.password,
      options: { data: { nama: body.nama.trim() }, emailRedirectTo: redirect.toString() },
    });
    if (error?.code === "over_email_send_rate_limit" || error?.message.toLowerCase().includes("email rate limit exceeded")) {
      return NextResponse.json({ error: "Batas email konfirmasi Supabase sudah tercapai. Tunggu sampai kuota email pulih sebelum mencoba lagi, atau minta pengelola mengatur SMTP khusus di Supabase Auth." }, { status: 429 });
    }
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, session: Boolean(data.session) });
  } catch { return NextResponse.json({ error: "Pendaftaran guru gagal. Coba lagi." }, { status: 500 }); }
}
