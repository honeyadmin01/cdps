import { getDashboardAuth } from "@/utils/dashboard-auth";
import SettingsForm from "./SettingsForm";

export default async function SettingsPage() {
  const { supabase, schoolId } = await getDashboardAuth();
  const { data: school } = await supabase
    .from("schools")
    .select("name, address, phone, email")
    .eq("id", schoolId)
    .maybeSingle();

  return (
    <SettingsForm
      initialForm={{
        name: school?.name ?? "",
        address: school?.address ?? "",
        phone: school?.phone ?? "",
        email: school?.email ?? "",
      }}
    />
  );
}
