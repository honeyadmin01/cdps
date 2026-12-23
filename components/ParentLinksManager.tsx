"use client";

import { useEffect, useState } from "react";

type Student={id:string;nama:string};
type LinkRow={parent_id:string;student_id:string;relationship:string;profiles:{nama:string;email:string|null};students:{nama:string}};
type Invite={id:string;email:string;student_id:string;expires_at:string;students:{nama:string}};
export default function ParentLinksManager({students}:{students:Student[]}) {
  const [rows,setRows]=useState<LinkRow[]>([]);
  const [invites,setInvites]=useState<Invite[]>([]);
  const [student,setStudent]=useState(students[0]?.id??"");
  const [email,setEmail]=useState("");
  const [url,setUrl]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function load(){const r=await fetch("/api/parent-links");if(!r.ok)return;const d=await r.json();setRows(d.links);setInvites(d.invitations);}
  useEffect(()=>{void load()},[]);
  async function invite(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/parent-links",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({student_id:student,email})});const d=await r.json();if(!r.ok)throw Error(d.error);setUrl(d.url);setEmail("");await load()}catch(e){setError(e instanceof Error?e.message:"Undangan gagal dibuat.")}finally{setBusy(false)}}
  async function revoke(row:LinkRow){if(!confirm("Cabut akses akun orang tua ini untuk siswa tersebut?"))return;const r=await fetch("/api/parent-links",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({parent_id:row.parent_id,student_id:row.student_id})});if(r.ok)await load();else setError("Gagal mencabut akses.")}
  return <div className="space-y-6">
    <form onSubmit={invite} className="rounded-xl border bg-white p-5 space-y-3">
      <h2 className="font-bold">Undang orang tua</h2>
      <label className="block text-sm">Siswa<select value={student} onChange={e=>setStudent(e.target.value)} required className="mt-1 block w-full rounded-lg border p-2">{students.map(s=><option key={s.id} value={s.id}>{s.nama}</option>)}</select></label>
      <label className="block text-sm">Email orang tua<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 block w-full rounded-lg border p-2"/></label>
      <button disabled={busy||!student} className="rounded-lg bg-primary px-4 py-2 font-bold text-white disabled:opacity-50">{busy?"Membuat undangan?":"Buat tautan undangan"}</button>
      {url&&<p className="break-all text-sm text-green-700">Bagikan tautan ini secara pribadi. Tautan hanya berlaku 7 hari. <a className="underline" href={url}>Buka</a><button type="button" className="ml-2 underline" onClick={()=>navigator.clipboard.writeText(url)}>Salin</button></p>}
      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
    <section className="space-y-2"><h2 className="font-bold">Akses aktif</h2>{rows.length===0&&<p className="text-sm text-gray-500">Belum ada orang tua tertaut.</p>}{rows.map(r=><article key={r.parent_id+r.student_id} className="flex items-center justify-between gap-3 rounded-lg border bg-white p-3 text-sm"><div><strong>{r.profiles?.nama}</strong> ? {r.profiles?.email}<div>{r.students?.nama} ? {r.relationship}</div></div><button className="text-red-700 underline" onClick={()=>void revoke(r)}>Cabut akses</button></article>)}</section>
    <section className="space-y-2"><h2 className="font-bold">Undangan belum diterima</h2>{invites.map(i=><p key={i.id} className="rounded-lg border bg-white p-3 text-sm">{i.email} ? {i.students?.nama} ? kedaluwarsa {new Date(i.expires_at).toLocaleDateString("id-ID")}</p>)}</section>
  </div>
}
