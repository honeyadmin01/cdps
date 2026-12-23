import { randomUUID } from "node:crypto";
import Link from "next/link";
import BillingForm from "@/components/BillingForm";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { getTierLabel } from "@/utils/subscription";

const labels: Record<string, string> = { pending: "Menunggu verifikasi", approved: "Disetujui", rejected: "Ditolak" };
const date = (value: string) => new Date(value).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" });

export default async function SubscriptionPage() {
  const { supabase, schoolId, profile, subscription } = await getDashboardAuth();
  const [students, requests, operator] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
    supabase.from("pro_requests").select("id,status,created_at,valid_until,amount_idr").eq("school_id", schoolId).order("created_at", { ascending: false }),
    supabase.from("billing_operators").select("user_id").eq("user_id", profile.id).maybeSingle(),
  ]);
  if (students.error || requests.error) throw students.error || requests.error;
  const tier = subscription?.tier ?? "gratis";
  const pending = requests.data?.find(row => row.status === "pending");
  return <main className="mx-auto max-w-3xl space-y-6 p-6">
    <h1 className="text-2xl font-bold">Paket &amp; Langganan</h1>
    {operator.data && <Link className="text-primary underline" href="/pengelola/langganan">Verifikasi pembayaran sekolah</Link>}
    <section className="space-y-1 rounded-xl border bg-white p-5">
      <h2 className="font-bold">Paket aktif ? {getTierLabel(tier)}</h2>
      <p>{students.count} dari {subscription?.max_students ?? 5} siswa ? Maksimal {subscription?.max_teachers ?? 3} guru</p>
      {subscription?.expires_at && <p>{tier === "gratis" ? "Paket sebelumnya berakhir" : "Berlaku hingga"} {date(subscription.expires_at)}</p>}
    </section>
    {tier !== "enterprise" && <section className="rounded-xl border bg-white p-5">
      <h2 className="font-bold">Pro ? Rp199.000 per bulan</h2>
      <p>Hingga 50 siswa dan laporan perkembangan triwulan.</p>
      {profile.role !== "admin" ? <p className="mt-3">Hubungi admin sekolah untuk mengajukan paket.</p>
        : pending ? <p className="mt-3">Pengajuan <strong>{pending.id}</strong> menunggu verifikasi.
          {" "}<a className="text-primary underline" href={"mailto:cdps@lumizo.my.id?subject=" + encodeURIComponent("Pembayaran Pro " + pending.id)}>Hubungi pengelola untuk instruksi transfer</a>.</p>
        : <BillingForm key={requests.data?.[0]?.id ?? "new"} requestId={randomUUID()} mode="request" renewal={tier === "pro"} />}
    </section>}
    <p>Untuk paket Enterprise atau perubahan paket khusus, <a href="mailto:cdps@lumizo.my.id" className="text-primary underline">hubungi pengelola CDPS</a>.</p>
    {!!requests.data?.length && <section><h2 className="mb-2 font-bold">Riwayat pengajuan Pro</h2>
      <ul className="divide-y rounded-xl border bg-white px-4">{requests.data.map(row => <li key={row.id} className="py-3">
        {date(row.created_at)} ? Rp{row.amount_idr.toLocaleString("id-ID")} ? {labels[row.status]}
        {row.valid_until && <span> ? Berlaku hingga {date(row.valid_until)}</span>}
      </li>)}</ul>
    </section>}
  </main>;
}
