import Link from "next/link";

const activities = [
  { initials: "NA", name: "Nadia A.", activity: "Membuat kolase warna", time: "09.15", color: "bg-[#EAE5FF] text-primary" },
  { initials: "AF", name: "Arka F.", activity: "Bermain balok bersama", time: "09.42", color: "bg-[#DFF4F1] text-[#087D78]" },
  { initials: "KA", name: "Kirana A.", activity: "Mengenal bentuk geometri", time: "10.05", color: "bg-[#FFF1D5] text-[#8B6800]" },
];

export default function DemoPreview() {
  return (
    <section aria-label="Pratinjau portal CDPS" className="border-y border-gray-100 bg-white py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Lihat cara kerjanya</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">Satu alur yang mudah diikuti sekolah dan orang tua.</h2>
          <p className="mt-4 text-base leading-7 text-gray-600">Guru mencatat aktivitas dan perkembangan anak. Sekolah mengelola informasi dalam satu tempat. Orang tua membuka laporan serta portofolio melalui portal pribadi.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/demo" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-light">Jelajahi demo <span aria-hidden="true" className="ml-2">→</span></Link>
            <span className="inline-flex min-h-11 items-center rounded-xl bg-gray-50 px-4 py-3 text-xs font-medium text-gray-500">Data pada pratinjau adalah data contoh</span>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-[#F8F9FC] shadow-[0_20px_60px_-36px_rgba(39,28,89,.4)]">
          <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-[10px] font-bold text-white">CD</span><div><p className="text-xs font-bold text-gray-800">TK Pelita Harapan</p><p className="text-[10px] text-gray-500">Portal sekolah · data demo</p></div></div>
            <span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-semibold text-green-700">Hari ini</span>
          </div>
          <div className="grid gap-3 p-3 sm:grid-cols-[1fr_190px] sm:gap-4 sm:p-5">
            <div className="rounded-xl border border-gray-100 bg-white p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between"><div><p className="text-[10px] text-gray-500">Aktivitas terbaru</p><h3 className="mt-0.5 text-sm font-bold text-gray-900">Catatan kelas A</h3></div><span className="rounded-lg bg-primary/5 px-2 py-1 text-[9px] font-semibold text-primary">Laporan harian</span></div>
              <div className="divide-y divide-gray-100">{activities.map((item) => <div key={item.initials} className="flex items-center gap-2.5 py-3 first:pt-1"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[9px] font-bold ${item.color}`}>{item.initials}</span><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-gray-800">{item.name}</p><p className="truncate text-[10px] text-gray-500">{item.activity}</p></div><span className="text-[9px] text-gray-400">{item.time}</span></div>)}</div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
              <div className="rounded-xl border border-gray-100 bg-white p-3"><p className="text-[10px] text-gray-500">Laporan dicatat</p><p className="mt-1 text-2xl font-bold text-gray-900">18</p><div className="mt-2 h-1.5 rounded-full bg-gray-100"><div className="h-full w-3/4 rounded-full bg-primary" /></div></div>
              <div className="rounded-xl border border-gray-100 bg-white p-3"><p className="text-[10px] text-gray-500">Portofolio kegiatan</p><p className="mt-1 text-2xl font-bold text-gray-900">12</p><div className="mt-2 flex gap-1"><span className="h-5 flex-1 rounded bg-[#DED7FF]"/><span className="h-5 flex-1 rounded bg-[#D4F0EB]"/><span className="h-5 flex-1 rounded bg-[#FFEAB5]"/></div></div>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-gray-200 bg-white px-4 py-3 text-[10px] text-gray-500 sm:px-5"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#F1EEFF] font-bold text-primary">P</span>Orang tua melihat informasi anak melalui portal pribadi.</div>
        </div>
      </div>
    </section>
  );
}
