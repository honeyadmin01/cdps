import { NextResponse } from "next/server";
import { checkRateLimit } from "@/utils/rate-limit";

const WA_NUMBER = "6289656059612";

function getClientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const { allowed } = checkRateLimit(`kontak:${ip}`);
  if (!allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const { nama, email, sekolah, pesan, website } = body;

    // Honeypot check — bots will fill this hidden field
    if (website) {
      return NextResponse.json({ success: true }); // Silently reject
    }

    if (!nama || !email || !pesan) {
      return NextResponse.json({ error: "Nama, email, dan pesan wajib diisi" }, { status: 400 });
    }

    const text = `*Pesan Baru dari CDPS*\nNama: ${nama}\nEmail: ${email}\nSekolah: ${sekolah || "-"}\n\nPesan:\n${pesan}`;

    const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

    return NextResponse.json({ success: true, waUrl });
  } catch {
    return NextResponse.json({ error: "Terjadi kesalahan. Silakan coba lagi." }, { status: 500 });
  }
}
