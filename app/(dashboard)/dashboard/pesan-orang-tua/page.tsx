import { redirect } from "next/navigation";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import ParentMessagesInbox from "@/components/ParentMessagesInbox";

export default async function ParentMessagesPage() {
  const { profile } = await getDashboardAuth();
  if (!profile.is_active || !["admin", "guru"].includes(profile.role)) redirect("/dashboard");
  return <main className="mx-auto max-w-5xl space-y-4 p-5 sm:p-8">
    <header><h1 className="text-2xl font-bold">Pesan Orang Tua</h1><p className="mt-1 text-sm text-gray-600">Percakapan hanya tersedia untuk anak yang tertaut ke akun orang tua.</p></header>
    <ParentMessagesInbox />
  </main>;
}
