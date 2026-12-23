import { redirect } from "next/navigation";
import ParentInteractions from "@/components/ParentInteractions";
import ParentSidebar from "@/components/ParentSidebar";
import { createClient } from "@/utils/supabase/server";
import { signedCpanelMediaUrl } from "@/utils/cpanel-media";

type Child = { student_id: string; student_name: string; class_name: string | null; school_name: string; relationship: string; school_id: string };
type Portfolio = { id: string; student_id: string; tanggal: string; judul: string | null; observasi: string | null; media_urls: unknown; students: { nama: string } | null };

export default async function ParentPortal() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await db.from("profiles").select("role,is_active").eq("id", user.id).maybeSingle();
  if (!profile?.is_active || profile.role !== "orang_tua") redirect("/ortu/daftar");

  const { data: children, error } = await db.rpc("parent_portal_students");
  if (error) throw error;
  const linkedChildren = (children ?? []) as Child[];
  const ids = linkedChildren.map((child) => child.student_id);
  const [reports, portfolios] = ids.length ? await Promise.all([
    db.from("daily_reports").select("id,school_id,student_id,tanggal,sesi,kehadiran,observasi_guru,catatan_ortu,students(nama)")
      .in("student_id", ids).eq("status", "published").order("tanggal", { ascending: false }).limit(100),
    db.from("portfolios").select("id,student_id,tanggal,judul,observasi,media_urls,students(nama)")
      .in("student_id", ids).order("tanggal", { ascending: false }).limit(100),
  ]) : [{ data: [], error: null }, { data: [], error: null }];
  if (reports.error || portfolios.error) throw reports.error || portfolios.error;

  const portfolioItems = await Promise.all(((portfolios.data ?? []) as Portfolio[]).map(async (item) => {
    const media = await Promise.all((Array.isArray(item.media_urls) ? item.media_urls : []).map(async (entry: unknown) => {
      const value = typeof entry === "string" ? entry : entry && typeof entry === "object" && "url" in entry ? String((entry as { url: unknown }).url) : "";
      if (!value) return null;
      if (/^https?:\/\//i.test(value)) return value;
      return signedCpanelMediaUrl(value) ?? `/api/portfolio-media?path=${encodeURIComponent(value)}`;
    }));
    return { ...item, media_urls: media.filter((value): value is string => Boolean(value)) };
  }));

  const displayName = user.user_metadata?.nama ?? user.email ?? "Orang tua";
  return (
    <main className="min-h-screen bg-[#F5F6FA]">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-xs font-bold text-white lg:hidden">CD</span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">CDPS · Portal Orang Tua</p><h1 className="mt-0.5 text-lg font-bold text-gray-950 sm:text-xl">Halo, {displayName}</h1></div></div>
          <div className="hidden items-center gap-3 sm:flex"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#EAE5FF] text-xs font-bold text-primary">{String(displayName).trim().slice(0, 1).toUpperCase()}</span><span className="max-w-48 truncate text-xs font-medium text-gray-600">{user.email}</span></div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6 lg:px-8">
        <ParentSidebar parentName={displayName} childrenCount={linkedChildren.length} />
        <div className="min-w-0 space-y-5">
          <section id="overview" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><p className="text-xs font-semibold text-primary">Ringkasan keluarga</p><h2 className="mt-1 text-xl font-bold text-gray-950">Anak yang tertaut</h2><p className="mt-1 text-sm text-gray-500">Pilih menu di samping untuk melihat laporan, portofolio, dan pesan sekolah.</p></div><span className="w-fit rounded-xl bg-[#F1EEFF] px-3 py-2 text-xs font-semibold text-primary">{linkedChildren.length} anak tertaut</span></div>
            {!linkedChildren.length ? <div className="mt-5 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5"><p className="text-sm font-semibold text-gray-800">Belum ada anak yang tertaut</p><p className="mt-1 text-sm text-gray-500">Hubungi admin daycare dan minta undangan untuk menghubungkan akun ini dengan anak Anda.</p></div> : <div className="mt-5 grid gap-3 sm:grid-cols-2">{linkedChildren.map((child) => <article key={child.student_id} className="rounded-xl border border-gray-200 bg-[#FCFCFE] p-4"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAE5FF] text-sm font-bold text-primary">{child.student_name.trim().slice(0, 1).toUpperCase()}</span><div className="min-w-0"><h3 className="truncate font-bold text-gray-900">{child.student_name}</h3><p className="mt-1 text-xs text-gray-500">{child.school_name}</p><p className="mt-1 text-xs text-gray-500">{child.class_name ?? "Kelas belum ditetapkan"} · {child.relationship}</p></div></div></article>)}</div>}
          </section>

          <section id="daily-report" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-semibold text-primary">Perkembangan anak</p><h2 className="mt-1 text-lg font-bold text-gray-950">Laporan harian</h2></div><span className="text-xs text-gray-400">{reports.data?.length ?? 0} laporan</span></div>
            {!reports.data?.length ? <div className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">Belum ada laporan terbit dari sekolah.</div> : <div className="space-y-3">{reports.data.map((report) => <article key={report.id} className="rounded-xl border border-gray-100 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-bold text-gray-900">{(report.students as unknown as { nama: string } | null)?.nama}</h3><p className="mt-1 text-xs text-gray-500">{report.tanggal}{report.sesi ? ` · ${report.sesi}` : ""}</p></div><span className="rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700">{report.kehadiran}</span></div>{report.observasi_guru && <p className="mt-3 text-sm leading-6 text-gray-700">{report.observasi_guru}</p>}{report.catatan_ortu && <p className="mt-3 rounded-lg bg-[#F5F3FF] p-3 text-sm leading-6 text-gray-700"><span className="font-semibold text-primary">Catatan untuk orang tua: </span>{report.catatan_ortu}</p>}</article>)}</div>}
          </section>

          <section id="portfolio" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-semibold text-primary">Cerita belajar</p><h2 className="mt-1 text-lg font-bold text-gray-950">Portofolio</h2></div><span className="text-xs text-gray-400">{portfolioItems.length} kegiatan</span></div>
            {!portfolioItems.length ? <div className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">Belum ada portofolio yang dibagikan sekolah.</div> : <div className="grid gap-3 sm:grid-cols-2">{portfolioItems.map((item) => <article key={item.id} className="overflow-hidden rounded-xl border border-gray-200"><div className="p-4"><div className="flex justify-between gap-3"><div><h3 className="text-sm font-bold text-gray-900">{(item.students as unknown as { nama: string } | null)?.nama}</h3><time className="mt-1 block text-xs text-gray-500">{item.tanggal}</time></div><span className="h-fit rounded-lg bg-[#E7F6F3] px-2 py-1 text-[10px] font-semibold text-[#087D78]">Kegiatan</span></div>{item.judul && <p className="mt-3 text-sm font-semibold text-gray-800">{item.judul}</p>}{item.observasi && <p className="mt-1 text-sm leading-6 text-gray-600">{item.observasi}</p>}</div>{item.media_urls.length > 0 && <div className="grid grid-cols-3 gap-1 border-t border-gray-100 bg-gray-50 p-2">{item.media_urls.map((url: string, index: number) => <a key={index} href={url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg bg-gray-200"><img src={url} alt={`Foto portofolio ${item.judul || "kegiatan anak"}`} className="aspect-square w-full object-cover transition hover:scale-105" loading="lazy" /></a>)}</div>}</article>)}</div>}
          </section>

          {linkedChildren.length > 0 && <div id="messages" className="scroll-mt-6"><ParentInteractions linkedChildren={linkedChildren.map(({ student_id, student_name, school_name, school_id }) => ({ student_id, student_name, school_name, school_id }))} reports={(reports.data ?? []) as { id: string; school_id: string; student_id: string; tanggal: string; judul?: string | null }[]} /></div>}
          <p className="px-1 pb-2 text-xs text-gray-500">Ada informasi yang perlu diperbaiki? Hubungi admin daycare.</p>
        </div>
      </div>
    </main>
  );
}
