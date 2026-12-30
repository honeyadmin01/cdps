import type { Metadata } from "next";
import { getPlatformAdminPageAuth } from "@/utils/admin-auth";
import AdminShell from "./AdminShell";

export const metadata: Metadata = {
  title: "Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = await getPlatformAdminPageAuth();

  return (
    <AdminShell
      profile={{
        nama: auth.profile.nama,
        email: auth.profile.email,
        role: auth.profile.role,
      }}
      isBillingOperator={auth.isBillingOperator}
    >
      {children}
    </AdminShell>
  );
}
