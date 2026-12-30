import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, retryAfterSeconds } from "@/utils/rate-limit";

export async function POST(req:Request){
  const ip=getClientIp(req);
  const {allowed,retryAfterMs}=await checkRateLimit("parent-register:"+ip);
  if(!allowed)return NextResponse.json({error:"Terlalu banyak percobaan. Coba lagi nanti."},{status:429,headers:{"Retry-After":String(retryAfterSeconds(retryAfterMs))}});
  try{
    const {name,email,password,token,consent}=await req.json();
    if(typeof name!=="string"||!name.trim()||typeof email!=="string"||typeof password!=="string"||password.length<8||typeof token!=="string"||consent!==true)
      return NextResponse.json({error:"Lengkapi nama, email, password minimal 8 karakter, dan persetujuan."},{status:400});
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if(!url||!key)return NextResponse.json({error:"Konfigurasi belum lengkap."},{status:500});
    const supabase=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const origin=new URL(req.url).origin;
    const emailRedirectTo=new URL("/auth/confirm",origin);
    emailRedirectTo.searchParams.set("next","/ortu/claim");
    emailRedirectTo.searchParams.set("invite",token);
    const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{nama:name.trim()},emailRedirectTo:emailRedirectTo.toString()}});
    if(error?.code==="over_email_send_rate_limit"||error?.message.toLowerCase().includes("email rate limit exceeded"))
      return NextResponse.json({error:"Batas email konfirmasi Supabase sudah tercapai. Tunggu sampai kuota email pulih sebelum mencoba lagi, atau minta pengelola mengatur SMTP khusus di Supabase Auth."},{status:429});
    if(error)return NextResponse.json({error:error.message},{status:400});
    if(data.session)return NextResponse.json({success:true,session:true});
    return NextResponse.json({success:true,session:false,message:"Buka email konfirmasi. Tautan undangan berlaku 7 hari."});
  }catch{return NextResponse.json({error:"Pendaftaran gagal. Coba lagi."},{status:500})}
}
