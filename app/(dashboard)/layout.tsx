import { getDashboardAuth } from "@/utils/dashboard-auth";
import { redirect } from "next/navigation";
import DashboardShell from "./DashboardShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let profile: Awaited<ReturnType<typeof getDashboardAuth>>["profile"];
  let subscription: Awaited<ReturnType<typeof getDashboardAuth>>["subscription"];

  try {
    const auth = await getDashboardAuth();
    profile = auth.profile;
    subscription = auth.subscription;
  } catch {
    redirect("/login");
  }

  return (
    <DashboardShell profile={profile} subscription={subscription}>
      {children}
    </DashboardShell>
  );
}
