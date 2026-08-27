import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        },
      },
    },
  );

  let user: any = null;
  let getUserError: any = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    user = data?.user ? { email: data.user.email, id: data.user.id } : null;
    getUserError = error?.message ?? null;
  } catch (e: any) {
    getUserError = e.message;
  }

  return NextResponse.json({
    cookieNames: allCookies.map(c => c.name),
    hasSession: !!user,
    user,
    getUserError,
  });
}
