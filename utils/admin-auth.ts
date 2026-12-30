import { NextResponse } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type PlatformAdminProfile = {
  id: string;
  nama: string;
  email: string | null;
  role: string;
  is_active: boolean;
};

export type PlatformAdminAuth =
  | {
      ok: true;
      user: { id: string; email?: string | null };
      supabase: Awaited<ReturnType<typeof createClient>>;
      profile: PlatformAdminProfile;
    }
  | { ok: false; response: NextResponse };

/**
 * Verify that the request belongs to an active account registered in
 * `platform_admins`. API routes must call this before using the service-role
 * client or mutating any data.
 */
export async function requirePlatformAdmin(): Promise<PlatformAdminAuth> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 }),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, nama, email, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[admin-auth] Gagal memuat profil:", profileError);
    return {
      ok: false,
      response: NextResponse.json({ error: "Gagal memeriksa akses admin." }, { status: 500 }),
    };
  }

  if (!profile || !profile.is_active) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Akses ditolak." }, { status: 403 }),
    };
  }

  const { data: admin, error: adminError } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    console.error("[admin-auth] Gagal memeriksa admin platform:", adminError);
    return {
      ok: false,
      response: NextResponse.json({ error: "Gagal memeriksa akses admin." }, { status: 500 }),
    };
  }

  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Akses ditolak." }, { status: 403 }),
    };
  }

  return {
    ok: true,
    user: { id: user.id, email: user.email },
    supabase,
    profile: profile as PlatformAdminProfile,
  };
}

export type PlatformAdminPageAuth = {
  user: { id: string; email?: string | null };
  supabase: Awaited<ReturnType<typeof createClient>>;
  profile: PlatformAdminProfile;
  isBillingOperator: boolean;
};

/**
 * Page-level gate for `/admin/*`. Guests are redirected to login, while
 * signed-in non-admins get a 404 so the panel is not exposed.
 */
export async function getPlatformAdminPageAuth(): Promise<PlatformAdminPageAuth> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profileResult, adminResult, operatorResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, nama, email, role, is_active")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("billing_operators")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (adminResult.error) throw adminResult.error;
  if (operatorResult.error) throw operatorResult.error;

  const profile = profileResult.data as PlatformAdminProfile | null;
  if (!profile || !profile.is_active || !adminResult.data) notFound();

  return {
    user: { id: user.id, email: user.email },
    supabase,
    profile,
    isBillingOperator: Boolean(operatorResult.data),
  };
}
