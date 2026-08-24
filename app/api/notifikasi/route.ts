import { NextResponse } from "next/server";
import { getDashboardAuth, createAdminClient } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";

export async function GET(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "notifikasi_wa")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get("limit") ?? "50");

  const { data, error } = await auth.supabase
    .from("notifications")
    .select("*, students(nama)")
    .eq("school_id", auth.schoolId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const auth = await getDashboardAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasFeature(auth.subscription, "notifikasi_wa")) {
    return NextResponse.json({ error: "Fitur ini membutuhkan paket Pro atau Enterprise" }, { status: 403 });
  }

  const body = await req.json();
  const { student_id, tipe, judul, pesan, target_wa } = body;

  if (!judul || !pesan) {
    return NextResponse.json({ error: "judul dan pesan wajib diisi" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Insert notifikasi
  const { data, error } = await admin
    .from("notifications")
    .insert({
      school_id: auth.schoolId,
      student_id: student_id || null,
      tipe: tipe || "info",
      judul,
      pesan,
      target_wa: target_wa || null,
      status: "pending",
      created_by: auth.user.id,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // TODO: Integrasikan dengan WhatsApp API (Fonnte/Wablas/etc)
  // Untuk sekarang, tandai sebagai "sent" untuk demo
  await admin
    .from("notifications")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", data.id);

  return NextResponse.json({ ...data, status: "sent" });
}
