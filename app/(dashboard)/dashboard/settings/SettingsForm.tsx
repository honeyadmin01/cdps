"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Phone, Mail, Save, Loader2, CreditCard, ArrowRight } from "lucide-react";
import { inputClass } from "@/components/ui/styles";

type SchoolForm = {
  name: string;
  address: string;
  phone: string;
  email: string;
};

export default function SettingsForm({ initialForm }: { initialForm: SchoolForm }) {
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState<SchoolForm>(initialForm);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/sekolah", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) setFeedback({ ok: true, text: "Profil berhasil disimpan" });
      else setFeedback({ ok: false, text: data.error || "Gagal menyimpan" });
    } catch {
      setFeedback({ ok: false, text: "Gagal menghubungi server" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Pengaturan</h1>
        <p className="text-gray-500 text-sm mt-1">Profil dan konfigurasi sekolah</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-pale flex items-center justify-center flex-shrink-0">
              <Building2 size={28} className="text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">{form.name || "Sekolah"}</h2>
              <p className="text-xs text-gray-400">Informasi profil sekolah</p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Sekolah</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Alamat</label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-3 text-gray-300" />
              <input value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Telepon</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3 top-3 text-gray-300" />
                <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-3 text-gray-300" />
                <input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} type="email" className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          {feedback && <span className={`text-sm ${feedback.ok ? "text-green-600" : "text-red-600"}`}>{feedback.text}</span>}
          <button type="submit" disabled={saving} className="ml-auto inline-flex items-center gap-2 bg-primary hover:bg-primary-light disabled:opacity-50 text-white text-sm font-bold px-6 py-2.5 rounded-full transition-all">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>

      <Link href="/dashboard/settings/subscription" className="mt-6 block bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all group">
        <div className="p-5 sm:p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0 group-hover:bg-purple-100 transition-colors">
              <CreditCard size={22} className="text-purple-600" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Paket &amp; Langganan</h3>
              <p className="text-xs text-gray-400">Kelola paket, upgrade, dan lihat status langganan</p>
            </div>
          </div>
          <ArrowRight size={18} className="text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </div>
      </Link>
    </div>
  );
}
