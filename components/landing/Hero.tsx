import Link from "next/link";

const QUICK_POINTS = ["Laporan harian", "Portofolio anak", "Portal orang tua"];

function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="absolute -inset-5 rounded-[2rem] bg-primary/10 blur-2xl" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_24px_70px_-28px_rgba(39,28,89,.35)]">
        <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-300" />
          <span className="ml-3 truncate text-xs text-gray-400">Portal sekolah · contoh data demo</span>
        </div>
        <div className="grid sm:grid-cols-[150px_1fr]">
          <aside className="hidden border-r border-gray-100 bg-[#FBFAFF] p-4 sm:block">
            <div className="mb-7 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-xs font-bold text-white">CD</span><span className="text-xs font-bold text-gray-800">TK Pelita</span></div>
            <div className="space-y-2 text-[11px]">
              <div className="rounded-lg bg-primary/10 px-3 py-2 font-semibold text-primary">Ringkasan</div>
              <div className="px-3 py-2 text-gray-500">Laporan harian</div>
              <div className="px-3 py-2 text-gray-500">Portofolio</div>
              <div className="px-3 py-2 text-gray-500">Data siswa</div>
            </div>
          </aside>
          <div className="p-4 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-primary">Ringkasan sekolah</p><h2 className="mt-1 text-lg font-bold text-gray-900 sm:text-xl">Selamat pagi, Bu Rina</h2><p className="mt-1 text-xs text-gray-500">Aktivitas belajar hari ini</p></div>
              <div className="grid h-9 w-9 place-items-center rounded-full bg-[#FFF5CF] text-xs font-bold text-[#785D00]">RR</div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[{ label: "Siswa aktif", value: "24", tone: "bg-[#F1EEFF] text-primary" }, { label: "Laporan", value: "18", tone: "bg-[#E9F8F7] text-[#087D78]" }, { label: "Portofolio", value: "12", tone: "bg-[#FFF7DC] text-[#8B6800]" }].map((item) => <div key={item.label} className="rounded-xl border border-gray-100 p-2.5 sm:p-3"><span className={`grid h-6 w-6 place-items-center rounded-md text-[10px] font-bold ${item.tone}`}>✓</span><p className="mt-2 text-base font-bold text-gray-900 sm:text-lg">{item.value}</p><p className="text-[9px] leading-tight text-gray-500 sm:text-[10px]">{item.label}</p></div>)}
            </div>
            <div className="mt-4 rounded-xl border border-gray-100 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between"><p className="text-xs font-bold text-gray-800">Laporan terbaru</p><span className="text-[10px] text-primary">Lihat semua</span></div>
              {[{ initials: "NA", name: "Nadia A.", detail: "Makan siang · Tidur siang", color: "bg-[#EAE5FF] text-primary" }, { initials: "AF", name: "Arka F.", detail: "Kegiatan seni · Portofolio", color: "bg-[#DFF4F1] text-[#087D78]" }].map((row) => <div key={row.name} className="flex items-center gap-2.5 border-t border-gray-50 py-2.5 first:border-0"><span className={`grid h-8 w-8 place-items-center rounded-full text-[9px] font-bold ${row.color}`}>{row.initials}</span><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-gray-800">{row.name}</p><p className="truncate text-[9px] text-gray-500">{row.detail}</p></div><span className="rounded-full bg-green-50 px-2 py-1 text-[9px] font-medium text-green-700">Terkirim</span></div>)}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-4 -left-3 hidden rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-lg sm:block"><p className="text-[10px] text-gray-500">Orang tua menerima</p><p className="mt-0.5 text-xs font-semibold text-gray-800">Laporan anak dalam satu portal</p></div>
    </div>
  );
}

export default function Hero() {
  return (
    <section aria-label="CDPS untuk daycare dan PAUD" className="relative overflow-hidden bg-[#FBFAFF]">
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/5 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[.95fr_1.05fr] lg:gap-14 lg:px-8 lg:pb-24 lg:pt-20">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/10 bg-white px-3.5 py-2 text-xs font-semibold text-primary shadow-sm"><span className="h-2 w-2 rounded-full bg-secondary" />Untuk daycare, PAUD, dan TK</div>
          <h1 className="max-w-2xl text-4xl font-bold leading-[1.1] tracking-tight text-gray-950 sm:text-5xl lg:text-[3.5rem]">Administrasi daycare lebih rapi. <span className="text-primary">Orang tua lebih dekat</span> dengan perkembangan anak.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-gray-600 sm:text-lg">Kelola laporan harian, portofolio kegiatan, dan akses orang tua dalam satu portal yang mudah dipakai oleh tim sekolah.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/demo" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Lihat Demo CDPS <span aria-hidden="true" className="ml-2">→</span></Link>
            <a href="https://wa.me/6289656059612?text=Halo%2C%20saya%20ingin%20konsultasi%20tentang%20CDPS%20untuk%20daycare" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:border-primary/30 hover:text-primary">Konsultasi via WhatsApp</a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-gray-500 sm:text-sm">{QUICK_POINTS.map((point) => <li key={point} className="flex items-center gap-2"><span className="text-secondary">✓</span>{point}</li>)}</ul>
        </div>
        <DashboardPreview />
      </div>
    </section>
  );
}
