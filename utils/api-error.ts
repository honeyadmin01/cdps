import { NextResponse } from "next/server";

/**
 * Extract the target URL from a Next.js `redirect()` error.
 * Digest format: `NEXT_REDIRECT;push|replace;<url>;<status>;`
 * Returns `null` when the error is not a redirect.
 */
function redirectTarget(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  const digest = (error as { digest?: unknown }).digest;
  if (typeof digest !== "string") return null;
  const parts = digest.split(";");
  return parts[0] === "NEXT_REDIRECT" ? (parts[2] ?? null) : null;
}

/**
 * Standard catch-block handler for API routes that call `getDashboardAuth()`.
 *
 * `getDashboardAuth()` uses `redirect()`, which works by throwing. That error
 * must never be swallowed into a generic 401, otherwise the intended redirect
 * is lost and real bugs become indistinguishable from "not logged in".
 *
 * - redirect to `/login`  -> 401 JSON (the contract client `fetch()`s expect)
 * - redirect to `/onboarding` -> 403 JSON (authenticated, but not onboarded)
 * - any other redirect -> rethrown so Next can turn it into a real redirect
 * - any other error -> logged server-side + generic 500 (internals not leaked)
 */
export function apiErrorResponse(error: unknown): NextResponse {
  const target = redirectTarget(error);

  if (target !== null) {
    if (target.startsWith("/login")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (target.startsWith("/onboarding")) {
      return NextResponse.json({ error: "Akun belum memiliki sekolah." }, { status: 403 });
    }
    throw error;
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  console.error("[api] Unhandled error:", error);
  return NextResponse.json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
}
