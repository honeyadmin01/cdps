import { NextResponse } from "next/server";
import { getDashboardAuth } from "@/utils/dashboard-auth";

export async function GET() {
  const auth = await getDashboardAuth();
  if (auth.profile.role !== "admin") return NextResponse.json({error:"Khusus admin sekolah"},{status:403});
  const {data,error}=await auth.supabase.from("parent_student_links").select("parent_id,student_id,relationship,consented_at,profiles(nama,email),students(nama)").eq("school_id",auth.schoolId);
  if(error)return NextResponse.json({error:"Gagal memuat tautan orang tua."},{status:500});
  const {data:invites, error:inviteError}=await auth.supabase.from("parent_invitations").select("id,email,student_id,expires_at,accepted_at,students(nama)").eq("school_id",auth.schoolId).is("accepted_at",null).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false});
  if(inviteError)return NextResponse.json({error:"Gagal memuat undangan."},{status:500});
  return NextResponse.json({links:data??[], invitations:invites??[]});
}

export async function POST(req:Request) {
  const auth=await getDashboardAuth();
  if(auth.profile.role!=="admin")return NextResponse.json({error:"Khusus admin sekolah"},{status:403});
  const body=await req.json().catch(()=>null);
  if(typeof body?.student_id!=="string"||typeof body?.email!=="string"||!body.email.includes("@"))
    return NextResponse.json({error:"Pilih siswa dan isi email orang tua yang valid."},{status:400});
  const {data,error}=await auth.supabase.rpc("create_parent_invitation",{student:body.student_id,parent_email:body.email,parent_relationship:typeof body.relationship==="string"?body.relationship:"Orang tua"});
  if(error)return NextResponse.json({error:"Gagal membuat undangan orang tua."},{status:400});
  const row=data?.[0];
  if(!row)return NextResponse.json({error:"Undangan tidak dapat dibuat."},{status:500});
  const url=new URL("/ortu/daftar",req.url);url.searchParams.set("token",row.invite_token);
  return NextResponse.json({id:row.invitation_id,url:url.toString()});
}

export async function DELETE(req:Request) {
  const auth=await getDashboardAuth();
  if(auth.profile.role!=="admin")return NextResponse.json({error:"Khusus admin sekolah"},{status:403});
  const body=await req.json().catch(()=>null);
  if(typeof body?.parent_id!=="string"||typeof body?.student_id!=="string")return NextResponse.json({error:"Tautan tidak valid."},{status:400});
  const {error}=await auth.supabase.rpc("revoke_parent_link",{parent:body.parent_id,student:body.student_id});
  if(error)return NextResponse.json({error:"Gagal mencabut akses."},{status:400});
  return NextResponse.json({success:true});
}
