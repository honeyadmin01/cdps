import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, retryAfterSeconds } from "@/utils/rate-limit";

function safeNext(value: string | null, origin: string) {
  if (!value) return "/dashboard";
  try {
    const target = new URL(value, origin);
    const token = target.searchParams.get("token");
    if (target.origin === origin && target.pathname === "/guru/claim" && token && /^[0-9a-f]{64}$/i.test(token)) {
      return `/guru/claim?token=${encodeURIComponent(token)}`;
    }
  } catch { /* Use the dashboard for invalid redirect values. */ }
  return "/dashboard";
}

function loginError(req: Request, error: string, next: string) {
  const url = new URL("/login", req.url);
  url.searchParams.set("error", error);
  if (next !== "/dashboard") url.searchParams.set("next", next);
  return NextResponse.redirect(url, { status: 303 });
}

export async function POST(req: Request) {
  const { allowed, retryAfterMs } = await checkRateLimit(`login:${getClientIp(req)}`);
  if (!allowed) {
    const response = NextResponse.redirect(new URL(`/login?error=Terlalu+banyak+percobaan.+Coba+lagi+dalam+${retryAfterSeconds(retryAfterMs)}+detik.`, req.url), { status: 303 });
    response.headers.set("Retry-After", String(retryAfterSeconds(retryAfterMs)));
    return response;
  }

  let next = "/dashboard";
  try {
    const contentType = req.headers.get("content-type") || "";
    let email: string;
    let password: string;
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams(await req.text());
      email = params.get("email") || "";
      password = params.get("password") || "";
      next = safeNext(params.get("next"), new URL(req.url).origin);
    } else {
      const json = await req.json();
      email = json.email || "";
      password = json.password || "";
      next = safeNext(typeof json.next === "string" ? json.next : null, new URL(req.url).origin);
    }
    if (!email || !password) return loginError(req, "Email dan password wajib diisi", next);

    const response = NextResponse.redirect(new URL(next, req.url), { status: 303 });
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: {
        getAll() { return []; },
        setAll(cookiesToSet) { cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options)); },
      },
    });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return loginError(req, error.message === "Invalid login credentials" ? "Email atau password salah" : error.message, next);
    if (!data.session) return loginError(req, "Gagal mendapatkan sesi", next);
    return response;
  } catch (cause) {
    return loginError(req, cause instanceof Error ? cause.message : "Terjadi kesalahan server", next);
  }
}
