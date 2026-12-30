import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

/**
 * Resolve `next` against our own origin. Anything that escapes it
 * (`//evil.com`, `https://evil.com`, `/\evil.com`, `@evil.com`) falls back
 * to `/dashboard`, so this can never become an open redirect.
 */
function safeNextPath(value: string | null, origin: string): string {
  if (!value) return "/dashboard";
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin) return "/dashboard";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/dashboard";
  }
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`);
}
