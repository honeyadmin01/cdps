"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function ClaimInvitation() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const value = new URLSearchParams(location.search).get("token") || sessionStorage.getItem("cdps_parent_invite");
    if (value) setToken(value);
    else setMessage("Token undangan tidak ditemukan. Buka kembali tautan undangan dari daycare atau minta admin mengirim undangan baru.");
    setReady(true);
  }, []);

  async function claim() {
    if (!consent || !token || busy) return;
    setBusy(true);
    setMessage("Memeriksa akun dan mengaktifkan akses…");
    try {
      const db = createClient();
      const { data: { user }, error: userError } = await db.auth.getUser();
      if (userError) throw userError;
      if (!user) {
        setMessage("Sesi masuk tidak ditemukan. Silakan masuk dengan email undangan.");
        router.replace("/login?next=" + encodeURIComponent(location.pathname + location.search));
        return;
      }

      const { error } = await db.rpc("accept_parent_invitation", {
        invite_token: token,
        parent_name: user.user_metadata?.nama ?? user.email ?? "",
        consent: true,
      }).abortSignal(AbortSignal.timeout(20000));
      if (error) {
        setMessage(error.message.includes("Email akun")
          ? "Email akun ini berbeda dari alamat email yang menerima undangan. Masuk dengan email undangan."
          : `Akses belum aktif: ${error.message}`);
        return;
      }

      sessionStorage.removeItem("cdps_parent_invite");
      setMessage("Akses berhasil diaktifkan. Membuka portal orang tua…");
      window.location.assign("/ortu");
    } catch (error) {
      setMessage(error instanceof Error ? `Tidak dapat mengaktifkan akses: ${error.message}` : "Tidak dapat mengaktifkan akses sekarang. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-5">
      <section className="max-w-md space-y-4 rounded-xl border bg-white p-6">
        <h1 className="text-xl font-bold">Aktifkan akses anak</h1>
        {ready && token && <>
          <p className="text-sm">Dengan melanjutkan, saya adalah orang tua/wali yang menerima undangan dan menyetujui CDPS memproses data anak untuk menampilkan laporan sekolah dan portofolio kepada akun ini.</p>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />Saya menyetujui penggunaan data untuk tujuan tersebut.</label>
          <button disabled={!consent || busy} onClick={() => void claim()} className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-50">
            {busy ? "Mengaktifkan…" : "Setujui dan buka portal"}
          </button>
        </>}
        {message && <p role={busy ? "status" : "alert"} aria-live="polite" className="text-sm text-red-700">{message}</p>}
      </section>
    </main>
  );
}
