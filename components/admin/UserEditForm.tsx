"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { inputClass } from "@/components/ui/styles";

export default function UserEditForm({
  user,
  onSaved,
}: {
  user: { id: string; nama: string; email: string | null; phone: string | null };
  onSaved?: () => Promise<void> | void;
}) {
  const [nama, setNama] = useState(user.nama);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          nama,
          phone: phone.trim() ? phone.trim() : null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFeedback({ ok: false, text: data.error || "Gagal menyimpan perubahan." });
        return;
      }
      setFeedback({ ok: true, text: "Data pengguna berhasil disimpan." });
      await onSaved?.();
    } catch {
      setFeedback({ ok: false, text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="admin-user-email" className="mb-1.5 block text-sm font-semibold text-gray-700">
          Email
        </label>
        <input
          id="admin-user-email"
          value={user.email ?? ""}
          readOnly
          className={`${inputClass} cursor-not-allowed bg-gray-50 text-gray-500`}
        />
        <p className="mt-1 text-xs text-gray-400">Email tidak dapat diubah dari panel admin.</p>
      </div>

      <div>
        <label htmlFor="admin-user-nama" className="mb-1.5 block text-sm font-semibold text-gray-700">
          Nama lengkap
        </label>
        <input
          id="admin-user-nama"
          value={nama}
          onChange={(event) => setNama(event.target.value)}
          required
          maxLength={120}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="admin-user-phone" className="mb-1.5 block text-sm font-semibold text-gray-700">
          Nomor telepon
        </label>
        <input
          id="admin-user-phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          maxLength={30}
          inputMode="tel"
          placeholder="Opsional"
          className={inputClass}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        {feedback ? (
          <p
            role="status"
            className={`text-sm ${feedback.ok ? "text-green-600" : "text-red-600"}`}
          >
            {feedback.text}
          </p>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={saving}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary-light disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? "Menyimpan..." : "Simpan Data"}
        </button>
      </div>
    </form>
  );
}
