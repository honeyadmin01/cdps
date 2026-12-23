const AUDIENCES = [
  { title: "Pengelola sekolah", description: "Lihat data siswa, aktivitas kelas, dan dokumentasi sekolah dari satu dashboard.", label: "Kelola sekolah", tone: "bg-[#F1EEFF] text-primary" },
  { title: "Guru", description: "Catat kegiatan dan perkembangan anak dengan alur kerja yang mudah diikuti.", label: "Catat aktivitas", tone: "bg-[#E7F6F3] text-[#087D78]" },
  { title: "Orang tua", description: "Buka laporan terbit dan portofolio anak lewat akun pribadi.", label: "Ikuti perkembangan", tone: "bg-[#FFF5D9] text-[#8B6800]" },
];

export default function ForWho() {
  return (
    <section aria-label="Untuk siapa CDPS" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Satu portal, tiga peran</p><h2 className="mt-3 max-w-xl text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">Setiap orang mendapat tampilan sesuai tugasnya.</h2></div>
          <p className="max-w-md text-sm leading-6 text-gray-600">Sekolah tetap mengelola akses dan informasi. Guru mencatat kegiatan, orang tua melihat informasi anak yang dibagikan.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {AUDIENCES.map((audience, index) => <article key={audience.title} className="rounded-2xl border border-gray-200 p-5 sm:p-6">
            <span className={`inline-flex rounded-lg px-3 py-1.5 text-[11px] font-semibold ${audience.tone}`}>{audience.label}</span>
            <div className="mt-6 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">0{index + 1}</span><h3 className="text-lg font-bold text-gray-900">{audience.title}</h3></div>
            <p className="mt-3 text-sm leading-6 text-gray-600">{audience.description}</p>
          </article>)}
        </div>
      </div>
    </section>
  );
}
