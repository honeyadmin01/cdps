import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";

export async function GET(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await auth.supabase
    .from("school_branding")
    .select("*")
    .eq("school_id", auth.schoolId)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? {
    primary_color: "#0D9488",
    sso_enabled: false,
  });
}

export async function PUT(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (auth.profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });

  if (!hasFeature(auth.subscription, "sso_branding")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { primary_color, logo_url, custom_domain, sso_enabled, sso_provider, footer_text } = body;


  const { data, error } = await auth.supabase
    .from("school_branding")
    .upsert({
      school_id: auth.schoolId,
      primary_color,
      logo_url,
      custom_domain,
      sso_enabled,
      sso_provider,
      footer_text,
      updated_at: new Date().toISOString(),
    }, { onConflict: "school_id" })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
