import Link from "next/link";
import { getDashboardAuth } from "@/utils/dashboard-auth";
import { hasFeature } from "@/utils/subscription";
import NotifikasiClient, { type NotificationItem, type StudentOption } from "./NotifikasiClient";

export default async function NotifikasiPage() {
  const { supabase, schoolId, subscription } = await getDashboardAuth();

  if (!hasFeature(subscription, "notifikasi_wa")) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-10 text-center">
          <h1 className="text-lg font-bold text-gray-900">Notifikasi WhatsApp</h1>
          <p className="text-sm text-gray-500 mt-2">Fitur ini membutuhkan paket Pro atau Enterprise.</p>
          <Link href="/dashboard/settings/subscription" className="mt-5 inline-flex items-center gap-2 bg-primary hover:bg-primary-light text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all">
            Lihat Paket &amp; Langganan
          </Link>
        </div>
      </div>
    );
  }

  const [notifResult, siswaResult] = await Promise.all([
    supabase
      .from("notifications")
      .select("*, students(nama)")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false })
      .range(0, 49),
    supabase
      .from("students")
      .select("id, nama, ortu_wa")
      .eq("school_id", schoolId)
      .order("nama")
      .range(0, 199),
  ]);

  const notifications: NotificationItem[] = (notifResult.data ?? []) as NotificationItem[];
  const students: StudentOption[] = (siswaResult.data ?? []) as StudentOption[];

  return <NotifikasiClient initialNotifications={notifications} students={students} />;
}
