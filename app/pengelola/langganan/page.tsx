import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import BillingForm from "@/components/BillingForm";

export default async function BillingAdminPage() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data: operator, error } = await db.from("billing_operators").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  if (!operator) notFound();
  const [{ data, error: listError }, { data: audit, error: auditError }] = await Promise.all([
    db.from("pro_requests").select("*").eq("status","pending").order("created_at"),
    db.from("billing_audit").select("*").order("occurred_at", { ascending: false }).limit(30),
  ]);
  if (listError || auditError) throw listError || auditError;
  const { data: schools, error: schoolsError } = await db.rpc("operator_school_overview");
  if (schoolsError) throw schoolsError;
  return <main className="mx-auto max-w-5xl space-y-8 p-6">
    <h1 className="text-2xl font-bold">Operasional CDPS</h1>
    <section className="space-y-4">
    <h2 className="text-xl font-semibold">Pengajuan pembayaran Pro</h2>
    {!data.length && <p>Tidak ada pengajuan yang menunggu verifikasi.</p>}
    {data.map(item => <article key={item.id} className="rounded-xl border bg-white p-5">
      <h2 className="font-bold">{item.school_name}</h2>
      <p>Pro · Rp{item.amount_idr.toLocaleString("id-ID")} untuk satu bulan</p>
      <p className="text-sm">Nomor pengajuan {item.id}</p>
      <BillingForm requestId={item.id} mode="review" />
    </article>)}
    </section>
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Sekolah</h2>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50"><tr><th className="p-3">Sekolah</th><th className="p-3">Kontak admin</th><th className="p-3">Siswa</th><th className="p-3">Guru</th><th className="p-3">Paket</th><th className="p-3">Berakhir</th></tr></thead>
          <tbody className="divide-y">{schools.map((school: { school_id: string; school_name: string; admin_name: string | null; admin_email: string | null; student_count: number; teacher_count: number; tier: string; status: string; expires_at: string | null; pending_request: string | null }) =>
            <tr key={school.school_id}>
              <td className="p-3 font-medium">{school.school_name}{school.pending_request && <div className="text-xs text-amber-700">Menunggu verifikasi</div>}</td>
              <td className="p-3">{school.admin_name ?? "—"}<div className="text-xs text-gray-500">{school.admin_email}</div></td>
              <td className="p-3">{school.student_count}</td><td className="p-3">{school.teacher_count}</td>
              <td className="p-3 capitalize">{school.tier} · {school.status}</td>
              <td className="p-3">{school.expires_at ? new Date(school.expires_at).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" }) : "—"}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Aktivitas billing terbaru</h2>
      {!audit.length && <p>Belum ada keputusan billing.</p>}
      <ul className="divide-y rounded-xl border bg-white px-4">{audit.map((entry: { id: number; school_name: string; action: string; actor: string; amount_idr: number; payment_reference: string | null; occurred_at: string }) =>
        <li key={entry.id} className="py-3"><strong>{entry.school_name}</strong> · {entry.action === "approved" ? "Disetujui" : "Ditolak"} · Rp{entry.amount_idr.toLocaleString("id-ID")} · {entry.payment_reference ?? "Tanpa pembayaran"}<div className="text-xs text-gray-500">{new Date(entry.occurred_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} · {entry.actor}</div></li>)}</ul>
    </section>
  </main>;
}
