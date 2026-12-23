import { getDashboardAuth } from "@/utils/dashboard-auth";
import ParentLinksManager from "@/components/ParentLinksManager";
import { redirect } from "next/navigation";

export default async function ParentAccessPage(){
  const {supabase,schoolId,profile}=await getDashboardAuth();
  if(profile.role!=="admin")redirect("/dashboard");
  const {data,error}=await supabase.from("students").select("id,nama").eq("school_id",schoolId).order("nama");
  if(error)throw error;
  return <main className="mx-auto max-w-3xl space-y-4 p-5 sm:p-8"><h1 className="text-2xl font-bold">Portal Orang Tua</h1><p className="text-sm text-gray-600">Tautkan akun orang tua ke siswa dan cabut akses bila diperlukan.</p><ParentLinksManager students={data??[]}/></main>
}
