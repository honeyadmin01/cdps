"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

type Props = { requestId: string; mode: "request" | "review"; renewal?: boolean };

export default function BillingForm({ requestId, mode, renewal }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
    setBusy(true);
    setMessage("");
    try {
      const db = createClient();
      const { error } = mode === "request"
        ? await db.rpc("request_pro", { request_id: requestId })
        : await db.rpc("review_pro", { request_id: requestId, approve: button.value === "approve", reference: form.get("reference") });
      if (error) {
        setMessage(error.code === "23505" ? "Referensi pembayaran sudah dipakai." : error.message);
        return;
      }
      setMessage(mode === "request" ? "Pengajuan tercatat." : "Keputusan tersimpan.");
      router.refresh();
    } catch {
      setMessage("Koneksi terputus. Muat ulang untuk memeriksa status.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="mt-4 space-y-3">
    {mode === "review" && <label className="block text-sm">Referensi transfer yang sudah diverifikasi
      <input name="reference" required pattern=".*\S.*" className="mt-1 block rounded-lg border px-3 py-2" />
    </label>}
    <button disabled={busy} value="approve" className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-50">
      {mode === "review" ? "Konfirmasi pembayaran" : renewal ? "Perpanjang Pro" : "Ajukan Pro"}
    </button>
    {mode === "review" && <button value="reject" formNoValidate disabled={busy} className="ml-3 underline">Tolak pengajuan</button>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>;
}
