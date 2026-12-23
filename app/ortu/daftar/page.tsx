"use client";
import {useState} from "react";
import {useRouter,useSearchParams} from "next/navigation";
import Link from "next/link";
export default function ParentSignup(){
 const token=useSearchParams().get("token")??"",router=useRouter();
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[consent,setConsent]=useState(false),[error,setError]=useState(""),[sent,setSent]=useState(false),[busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{sessionStorage.setItem("cdps_parent_invite",token);const r=await fetch("/api/ortu/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,password,token,consent})});const d=await r.json();if(!r.ok)throw Error(d.error);if(d.session){router.replace("/ortu/claim?token="+encodeURIComponent(token));return}setSent(true)}catch(e){setError(e instanceof Error?e.message:"Pendaftaran gagal.")}finally{setBusy(false)}}
 if(!token)return <main className="mx-auto max-w-md p-8"><p>Tautan undangan tidak ditemukan.</p></main>;
 return <main className="mx-auto flex min-h-screen max-w-md items-center p-5"><section className="w-full rounded-2xl border bg-white p-6 shadow-sm"><h1 className="text-xl font-bold">Akun Portal Orang Tua</h1>{sent?<p className="mt-4 text-sm">Pendaftaran diterima. {error||"Buka email untuk mengonfirmasi alamat dan mengaktifkan akses."}<Link className="ml-1 text-primary underline" href="/login">Masuk</Link></p>:<form className="mt-5 space-y-4" onSubmit={submit}>
<label className="block text-sm">Nama orang tua<input required value={name} onChange={e=>setName(e.target.value)} className="mt-1 w-full rounded-lg border p-2"/></label>
<label className="block text-sm">Email undangan<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full rounded-lg border p-2"/></label>
<label className="block text-sm">Password<input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded-lg border p-2"/></label>
<label className="flex gap-2 text-sm"><input required type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Saya adalah orang tua/wali yang diundang dan menyetujui CDPS memproses data anak untuk menampilkan laporan sekolah dan portofolio kepada akun ini.</span></label>
{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}<button disabled={busy} className="w-full rounded-lg bg-primary p-3 font-bold text-white disabled:opacity-50">{busy?"Memproses?":"Daftar dan lanjutkan"}</button>
</form>}</section></main>
}
