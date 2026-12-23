const FEATURES = [
  { number: "01", title: "Laporan harian anak", desc: "Catat kehadiran, kegiatan, makan, tidur, dan observasi guru dengan format yang rapi.", icon: "L", tone: "bg-[#F1EEFF] text-primary" },
  { number: "02", title: "Portofolio kegiatan", desc: "Simpan cerita belajar dan foto kegiatan anak sebagai dokumentasi yang mudah dibagikan.", icon: "P", tone: "bg-[#E7F6F3] text-[#087D78]" },
  { number: "03", title: "Portal orang tua", desc: "Orang tua melihat laporan terbit dan portofolio anak melalui akses pribadi.", icon: "O", tone: "bg-[#FFF5D9] text-[#8B6800]" },
  { number: "04", title: "Data sekolah terpusat", desc: "Kelola data siswa, kelas, guru, dan aktivitas harian dalam satu dashboard sekolah.", icon: "S", tone: "bg-[#EAF1FF] text-[#315A9C]" },
];

export default function Features() {
  return (
    <section id="fitur" aria-label="Fitur CDPS" className="bg-[#F8F9FC] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Fitur inti</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">Rutinitas sekolah tercatat. Informasi keluarga lebih jelas.</h2>
          <p className="mt-4 text-base leading-7 text-gray-600">CDPS membantu tim daycare mengelola catatan harian dan berbagi perkembangan anak dengan orang tua.</p>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:gap-5">
          {FEATURES.map((feature) => <article key={feature.number} className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between"><span className={`grid h-11 w-11 place-items-center rounded-xl text-sm font-bold ${feature.tone}`}>{feature.icon}</span><span className="text-xs font-semibold tracking-wider text-gray-300">{feature.number}</span></div>
            <h3 className="mt-5 text-lg font-bold text-gray-900">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600">{feature.desc}</p>
          </article>)}
        </div>
      </div>
    </section>
  );
}
