import { NextResponse } from "next/server";
import { getDashboardAuth, createAdminClient } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "absensi_geofence")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Enterprise" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const tanggal = searchParams.get("tanggal") ?? new Date().toISOString().split("T")[0];
  const profile_id = searchParams.get("profile_id");

  let query = auth.supabase
    .from("attendance")
    .select("*, profiles(nama, role)")
    .eq("tanggal", tanggal)
    .order("check_in", { ascending: false });

  if (profile_id) {
    query = query.eq("profile_id", profile_id);
  } else {
    // Filter by school: get all profiles in this school
    const { data: schoolProfiles } = await auth.supabase
      .from("profiles")
      .select("id")
      .eq("school_id", auth.schoolId);
    const ids = schoolProfiles?.map(p => p.id) ?? [];
    query = query.in("profile_id", ids);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "absensi_geofence")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { profile_id, action, lat, lng } = body;

  if (!profile_id || !action) {
    return NextResponse.json({ error: "profile_id dan action wajib diisi" }, { status: 400 });
  }

  const admin = createAdminClient();
  const today = new Date().toISOString().split("T")[0];

  // Check geofence - for now, accept any location within 100m of school
  // In production, store school geofence coordinates in school_branding
  if (lat && lng) {
    // Geofence check placeholder - currently allows all locations
    // In production: compare against stored school lat/lng with radius
  }

  if (action === "check_in") {
    const { data: existing } = await admin
      .from("attendance")
      .select("id")
      .eq("profile_id", profile_id)
      .eq("tanggal", today)
      .single();

    if (existing) {
      return NextResponse.json({ error: "Sudah check-in hari ini" }, { status: 400 });
    }

    const { data, error } = await admin
      .from("attendance")
      .insert({
        profile_id,
        tanggal: today,
        check_in: new Date().toISOString(),
        status: "hadir",
        lat: lat || null,
        lng: lng || null,
      })
      .select("*, profiles(nama)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  if (action === "check_out") {
    const { data: existing } = await admin
      .from("attendance")
      .select("id, check_in")
      .eq("profile_id", profile_id)
      .eq("tanggal", today)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "Belum check-in hari ini" }, { status: 400 });
    }

    const { data, error } = await admin
      .from("attendance")
      .update({ check_out: new Date().toISOString() })
      .eq("id", existing.id)
      .select("*, profiles(nama)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  return NextResponse.json({ error: "action harus 'check_in' atau 'check_out'" }, { status: 400 });
}
