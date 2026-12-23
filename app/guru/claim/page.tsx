"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function ClaimTeacherInvite() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("Memeriksa undangan…");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const invite = new URLSearchParams(location.search).get("token") || sessionStorage.getItem("cdps_teacher_invite");
    if (!invite) { setMessage("Token undangan tidak ditemukan. Minta admin mengirim undangan baru."); return; }
    setToken(invite);
    void (async () => {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) setMessage("Masuk dengan email yang menerima undangan untuk melanjutkan.");
      else setMessage(`Undangan untuk ${user.email}. Tekan tombol untuk mengaktifkan akun guru.`);
    })();
  }, []);

  async function accept() {
    if (!token || busy) return;
    setBusy(true); setMessage("Mengaktifkan akses guru…");
    try {
      const db = createClient();
      const { data: { user }, error: userError } = await db.auth.getUser();
      if (userError) throw userError;
      if (!user) { location.assign(`/login?next=${encodeURIComponent(`/guru/claim?token=${token}`)}`); return; }
      const { error } = await db.rpc("accept_teacher_invitation", { invite_token: token }).abortSignal(AbortSignal.timeout(20000));
      if (error) throw error;
      sessionStorage.removeItem("cdps_teacher_invite");
      setMessage("Akses guru aktif. Membuka dashboard…");
      window.location.assign("/dashboard");
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Undangan belum bisa diterima. Coba lagi."); }
    finally { setBusy(false); }
  }

  return <main className="grid min-h-screen place-items-center bg-gray-50 p-5"><section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
    <p className="text-xs font-bold uppercase tracking-widest text-primary">Akses sekolah</p><h1 className="mt-2 text-2xl font-bold text-gray-950">Terima undangan guru</h1><p role="status" aria-live="polite" className="mt-3 text-sm leading-6 text-gray-600">{message}</p>
    <button disabled={!token || busy} onClick={() => void accept()} className="mt-5 w-full rounded-xl bg-primary px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? "Memproses…" : "Aktifkan akun guru"}</button>
  </section></main>;
}
