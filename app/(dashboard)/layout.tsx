import { getDashboardAuth } from "@/utils/dashboard-auth";
import DashboardShell from "./DashboardShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, subscription } = await getDashboardAuth();

  return (
    <DashboardShell profile={profile} subscription={subscription}>
      {children}
    </DashboardShell>
  );
}
