"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Logo from "@/components/Logo";
import SiteFooter from "@/components/SiteFooter";
import { Icon } from "@/components/decorative/FeatureIcon";

export default function KontakPage() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ nama: "", email: "", sekolah: "", pesan: "", website: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError("");
    try {
      const res = await fetch("/api/kontak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal");
      window.open(data.waUrl, "_blank", "noopener"); setSent(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Error"); } finally { setLoading(false); }
  };

  return (<>
    <Header><Link href="/" aria-label="CDPS"><Logo size="sm" /></Link>
      <div className="flex items-center gap-4 sm:gap-6">
        <Link href="/blog" className="text-sm text-gray-500 hover:text-primary font-medium transition-colors">Blog</Link>
        <Link href="/#pricing" className="text-sm text-gray-500 hover:text-primary font-medium transition-colors">Harga</Link>
        <Link href="/demo" className="bg-accent hover:bg-accent-dark text-primary text-sm font-bold px-5 py-2 rounded-full transition-all hover:shadow-lg hover:shadow-accent/30">Coba Demo</Link>
      </div>
    </Header>
    <main className="flex-1 pt-16"><section className="py-16 sm:py-20"><div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8"><div className="grid lg:grid-cols-5 gap-10 lg:gap-16">
      <div className="lg:col-span-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Hubungi Kami</h1>
        <p className="text-gray-500 leading-relaxed mb-8">Punya pertanyaan atau ingin mendaftarkan sekolah?</p>
        <div className="space-y-6">
          <div className="flex items-start gap-4"><div className="w-10 h-10 rounded-xl bg-primary-pale flex items-center justify-center flex-shrink-0"><Icon name="mail" size={18} className="text-primary" /></div><div><p className="text-sm font-semibold text-gray-900">Email</p><a href="mailto:cdps@lumizo.my.id" className="text-sm text-primary hover:underline">cdps@lumizo.my.id</a></div></div>
          <div className="flex items-start gap-4"><div className="w-10 h-10 rounded-xl bg-[#FEF9E7] flex items-center justify-center flex-shrink-0"><Icon name="whatsapp" size={18} className="text-accent" /></div><div><p className="text-sm font-semibold text-gray-900">WhatsApp</p><a href="https://wa.me/6289656059612" target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">0896-5605-9612</a><p className="text-xs text-gray-400 mt-0.5">Senin-Jumat, 08:00-17:00 WIB</p></div></div>
          <div className="flex items-start gap-4"><div className="w-10 h-10 rounded-xl bg-[#E6F9FA] flex items-center justify-center flex-shrink-0"><Icon name="sekolah" size={18} className="text-secondary" /></div><div><p className="text-sm font-semibold text-gray-900">Kantor</p><p className="text-sm text-gray-500">Lumizo, Indonesia</p></div></div>
        </div>
        <div className="mt-10 p-6 bg-gradient-to-br from-primary-pale to-white rounded-2xl border border-primary-pale"><h3 className="text-sm font-bold text-gray-900 mb-2">Lebih suka WhatsApp?</h3><p className="text-sm text-gray-500 mb-4">Klik tombol di bawah untuk chat langsung.</p><a href="https://wa.me/6289656059612" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-secondary hover:bg-[#03A0A8] text-white font-bold px-6 py-3 rounded-full text-sm transition-all"><Icon name="whatsapp" size={16} />Chat WhatsApp</a></div>
      </div>
      <div className="lg:col-span-3"><div className="bg-white rounded-3xl border border-gray-100 p-6 lg:p-8 shadow-sm">
        {sent ? (<div className="text-center py-16"><div className="w-16 h-16 rounded-full bg-primary-pale flex items-center justify-center mx-auto mb-4"><Icon name="checklist" size={24} className="text-secondary" /></div><h3 className="text-xl font-bold text-gray-900 mb-2">Pesan Terkirim!</h3><p className="text-gray-500 text-sm mb-6">Tim kami akan menghubungi Anda dalam 1-2 hari kerja.</p><button onClick={() => { setSent(false); setForm({ nama: "", email: "", sekolah: "", pesan: "", website: "" }); }} className="text-sm text-primary font-semibold hover:underline">Kirim pesan lain</button></div>) : (<><h2 className="text-xl font-bold text-gray-900 mb-6">Kirim Pesan</h2><form onSubmit={handleSubmit} className="space-y-4"><div className="absolute -left-[9999px] opacity-0 h-0 overflow-hidden" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></div><div><label htmlFor="nama" className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label><input id="nama" required value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="Masukkan nama Anda" /></div><div><label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label><input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="contoh@email.com" /></div><div><label htmlFor="sekolah" className="block text-sm font-medium text-gray-700 mb-1">Nama Sekolah</label><input id="sekolah" value={form.sekolah} onChange={(e) => setForm({ ...form, sekolah: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="Nama sekolah (opsional)" /></div><div><label htmlFor="pesan" className="block text-sm font-medium text-gray-700 mb-1">Pesan</label><textarea id="pesan" required rows={4} value={form.pesan} onChange={(e) => setForm({ ...form, pesan: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none" placeholder="Tulis pesan Anda..." /></div>{error && <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">{error}</p>}<button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary-light disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-6 py-3.5 rounded-xl text-sm transition-all hover:shadow-lg">{loading ? "Mengirim..." : "Kirim Pesan"}</button></form></>)}
      </div></div>
    </div></div></section></main>
    <SiteFooter />
  </>);
}