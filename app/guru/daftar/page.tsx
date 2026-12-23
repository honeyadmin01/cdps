"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

export default function TeacherSignupPage() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      sessionStorage.setItem("cdps_teacher_invite", token);
      const response = await fetch("/api/guru/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nama, email, password, token }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pendaftaran gagal.");
      if (result.session) { router.replace(`/guru/claim?token=${encodeURIComponent(token)}`); return; }
      setSent(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Pendaftaran guru gagal."); }
    finally { setBusy(false); }
  }

  if (!token) return <main className="grid min-h-screen place-items-center bg-gray-50 p-5"><section className="rounded-2xl border bg-white p-6"><h1 className="font-bold">Undangan guru tidak ditemukan</h1><p className="mt-2 text-sm text-gray-600">Minta admin sekolah mengirimkan ulang tautan undangan.</p></section></main>;

  const claimPath = `/guru/claim?token=${encodeURIComponent(token)}`;
  return <main className="grid min-h-screen place-items-center bg-gray-50 p-5"><section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
    <p className="text-xs font-bold uppercase tracking-widest text-primary">Undangan sekolah</p><h1 className="mt-2 text-2xl font-bold text-gray-950">Aktifkan akun guru</h1>
    {sent ? <div className="mt-5 rounded-xl bg-green-50 p-4 text-sm leading-6 text-green-800">Pendaftaran diterima. Buka email untuk konfirmasi. Setelah itu, Anda akan kembali ke halaman aktivasi akses sekolah.</div> : <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-medium text-gray-700">Nama lengkap<input required value={nama} onChange={event => setNama(event.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3" /></label>
      <label className="block text-sm font-medium text-gray-700">Email undangan<input required type="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3" /></label>
      <label className="block text-sm font-medium text-gray-700">Buat password<input required minLength={8} type="password" value={password} onChange={event => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3" /><span className="mt-1 block text-xs text-gray-500">Minimal 8 karakter.</span></label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-primary px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? "Memproses…" : "Daftar dan lanjutkan"}</button>
    </form>}
    <p className="mt-5 text-center text-sm text-gray-500">Sudah punya akun? <Link className="font-semibold text-primary hover:underline" href={`/login?next=${encodeURIComponent(claimPath)}`}>Masuk untuk menerima undangan</Link></p>
  </section></main>;
}
