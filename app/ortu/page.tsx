import {redirect} from "next/navigation";
import ParentLogout from "@/components/ParentLogout";
import ParentInteractions from "@/components/ParentInteractions";
import {createClient} from "@/utils/supabase/server";
import {signedCpanelMediaUrl} from "@/utils/cpanel-media";

type Child={student_id:string;student_name:string;class_name:string|null;school_name:string;relationship:string;school_id:string};
export default async function ParentPortal(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:profile}=await db.from("profiles").select("role,is_active").eq("id",user.id).maybeSingle();
 if(!profile?.is_active||profile.role!=="orang_tua")redirect("/ortu/daftar");
 const {data:children,error}=await db.rpc("parent_portal_students");if(error)throw error;
 const ids=(children??[]).map((child:Child)=>child.student_id);
 const [reports,portfolios]=ids.length?await Promise.all([
  db.from("daily_reports").select("id,school_id,student_id,tanggal,sesi,kehadiran,mood_datang,kondisi_kesehatan,sarapan,makan_siang,tidur_siang,observasi_guru,catatan_ortu,students(nama)").in("student_id",ids).eq("status","published").order("tanggal",{ascending:false}).limit(100),
  db.from("portfolios").select("id,student_id,tanggal,judul,observasi,aspek,media_urls,students(nama)").in("student_id",ids).order("tanggal",{ascending:false}).limit(100)
 ]):[{data:[],error:null},{data:[],error:null}];
 if(reports.error||portfolios.error)throw reports.error||portfolios.error;
 const portfolioItems=await Promise.all((portfolios.data??[]).map(async (item:any)=>{
  const media=await Promise.all((Array.isArray(item.media_urls)?item.media_urls:[]).map(async (entry:unknown)=>{
   const value=typeof entry==="string"?entry:entry&&typeof entry==="object"&&"url" in entry?String((entry as {url:unknown}).url):"";
   if(!value)return null;
   if(/^https?:\/\//i.test(value))return value;
   const cpanelUrl=signedCpanelMediaUrl(value);
   if(cpanelUrl)return cpanelUrl;
   return `/api/portfolio-media?path=${encodeURIComponent(value)}`;
  }));
  return {...item,media_urls:media.filter(Boolean)};
 }));
 return <main className="mx-auto min-h-screen max-w-4xl space-y-6 p-5 sm:p-8"><header><p className="text-sm text-primary">CDPS ? Portal Orang Tua</p><h1 className="mt-1 text-2xl font-bold">Halo, {user.user_metadata?.nama??user.email}</h1></header>
 {!children?.length?<section className="rounded-xl border bg-white p-5">Belum ada anak yang tertaut. Hubungi admin daycare untuk meminta undangan.</section>:<><section className="grid gap-3 sm:grid-cols-2">{children.map((c:Child)=><article key={c.student_id} className="rounded-xl border bg-white p-4"><h2 className="font-bold">{c.student_name}</h2><p className="text-sm text-gray-600">{c.school_name} ? {c.class_name??"Kelas belum ditetapkan"} ? {c.relationship}</p></article>)}</section>
 <section><h2 className="mb-3 text-lg font-bold">Laporan harian</h2>{!reports.data?.length?<p className="text-sm text-gray-500">Belum ada laporan terbit.</p>:<div className="space-y-3">{reports.data.map(r=><article key={r.id} className="rounded-xl border bg-white p-4"><div className="flex justify-between gap-3"><h3 className="font-bold">{(r.students as unknown as {nama:string}|null)?.nama}</h3><time className="text-xs text-gray-500">{r.tanggal}</time></div><p className="mt-1 text-sm">Kehadiran: {r.kehadiran}{r.sesi&&" ? "+r.sesi}</p>{r.observasi_guru&&<p className="mt-3 text-sm text-gray-700">{r.observasi_guru}</p>}{r.catatan_ortu&&<p className="mt-2 rounded-lg bg-primary/5 p-3 text-sm">Catatan: {r.catatan_ortu}</p>}</article>)}</div>}</section>
 <section><h2 className="mb-3 text-lg font-bold">Portofolio</h2>{!portfolioItems.length?<p className="text-sm text-gray-500">Belum ada portofolio.</p>:<div className="grid gap-3 sm:grid-cols-2">{portfolioItems.map((p:any)=><article key={p.id} className="rounded-xl border bg-white p-4"><div className="flex justify-between gap-3"><h3 className="font-bold">{(p.students as unknown as {nama:string}|null)?.nama}</h3><time className="text-xs text-gray-500">{p.tanggal}</time></div>{p.judul&&<p className="mt-2 text-sm font-medium">{p.judul}</p>}<p className="mt-2 text-sm text-gray-700">{p.observasi}</p>{p.media_urls.length>0&&<div className="mt-3 grid grid-cols-3 gap-2">{p.media_urls.map((url:string,index:number)=><a key={index} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Portofolio ${p.judul||"anak"}`} className="aspect-square w-full rounded-lg object-cover" loading="lazy"/></a>)}</div>}</article>)}</div>}</section></>}
 <ParentInteractions linkedChildren={(children ?? []).map((child:Child)=>({student_id:child.student_id,student_name:child.student_name,school_name:child.school_name,school_id:child.school_id}))} reports={(reports.data ?? []) as {id:string;school_id:string;student_id:string;tanggal:string;judul?:string|null}[]}/>
 <ParentLogout/><p className="text-xs text-gray-500">Ada informasi yang perlu diperbaiki? Hubungi admin sekolah.</p>
 </main>
}
