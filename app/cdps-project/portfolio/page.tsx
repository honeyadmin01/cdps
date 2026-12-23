import { redirect } from "next/navigation";
import PortofolioPage from "../../(dashboard)/dashboard/portofolio/page";
import { getDashboardAuth } from "@/utils/dashboard-auth";

export default async function PortfolioUploadRoute() {
  const { profile } = await getDashboardAuth();
  if (!profile.is_active || !["admin", "guru"].includes(profile.role)) redirect("/login");
  return <PortofolioPage enableUpload />;
}
