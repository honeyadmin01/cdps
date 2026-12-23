"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

export default function ConfirmEmailPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Memverifikasi email…");

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(window.location.search);
    const requestedNext = query.get("next");
    const next = requestedNext === "/onboarding" || requestedNext === "/ortu/claim" || requestedNext === "/guru/claim"
      ? requestedNext
      : "/dashboard";
    const invite = next === "/ortu/claim" || next === "/guru/claim" ? query.get("invite") : null;

    async function confirmEmail() {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const errorCode = params.get("error_code");
      const errorDescription = params.get("error_description");
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);

      if (errorCode || errorDescription) {
        if (active) setMessage("Link konfirmasi tidak valid atau sudah kedaluwarsa. Minta email konfirmasi baru.");
        return;
      }

      const supabase = createClient();
      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) {
          if (active) setMessage("Konfirmasi gagal atau link sudah kedaluwarsa. Minta email konfirmasi baru.");
          return;
        }
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email_confirmed_at) {
        if (active) setMessage("Link konfirmasi tidak valid atau sudah kedaluwarsa. Minta email konfirmasi baru.");
        return;
      }

      const savedInvite = invite || (next === "/ortu/claim"
        ? sessionStorage.getItem("cdps_parent_invite")
        : next === "/guru/claim" ? sessionStorage.getItem("cdps_teacher_invite") : null);
      router.replace(savedInvite ? `${next}?token=${encodeURIComponent(savedInvite)}` : next);
      router.refresh();
    }

    void confirmEmail();
    return () => { active = false; };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <section className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">Konfirmasi email</h1>
        <p className="mt-3 text-sm text-gray-600">{message}</p>
        {message.startsWith("Link konfirmasi") && (
          <Link href="/login" className="mt-5 inline-block font-semibold text-primary hover:underline">
            Kembali ke login
          </Link>
        )}
      </section>
    </main>
  );
}
