import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";

export async function GET(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "live_cctv")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const { data, error } = await auth.supabase
    .from("cctv_cameras")
    .select("*")
    .eq("school_id", auth.schoolId)
    .order("nama");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (auth.profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });

  if (!hasFeature(auth.subscription, "live_cctv")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { nama, stream_url, location } = body;

  if (!nama || !stream_url) {
    return NextResponse.json({ error: "nama dan stream_url wajib diisi" }, { status: 400 });
  }


  const { data, error } = await auth.supabase
    .from("cctv_cameras")
    .insert({
      school_id: auth.schoolId,
      nama,
      stream_url,
      location: location || null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function PUT(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (auth.profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });

  if (!hasFeature(auth.subscription, "live_cctv")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { id, nama, stream_url, location, is_active } = body;

  if (!id) return NextResponse.json({ error: "id wajib diisi" }, { status: 400 });


  const { data, error } = await auth.supabase
    .from("cctv_cameras")
    .update({ nama, stream_url, location, is_active })
    .eq("id", id)
    .eq("school_id", auth.schoolId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function DELETE(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (auth.profile.role !== "admin") return NextResponse.json({ error: "Khusus admin sekolah" }, { status: 403 });

  if (!hasFeature(auth.subscription, "live_cctv")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id wajib diisi" }, { status: 400 });


  const { error } = await auth.supabase
    .from("cctv_cameras")
    .delete()
    .eq("id", id)
    .eq("school_id", auth.schoolId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
