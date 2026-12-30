import { getPlatformAdminPageAuth } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { listBillingOperators, listPlatformAdmins } from "@/utils/admin-data";
import AccessManager from "@/components/admin/AccessManager";
import type { InternalAccessRow } from "@/components/admin/types";

export const dynamic = "force-dynamic";

export default async function AdminAccessPage() {
  const auth = await getPlatformAdminPageAuth();
  const admin = createAdminClient();
  const [admins, operators] = await Promise.all([
    listPlatformAdmins(admin, auth.user.id),
    listBillingOperators(admin, auth.user.id),
  ]);

  return (
    <AccessManager
      initialAdmins={admins as InternalAccessRow[]}
      initialOperators={operators as InternalAccessRow[]}
    />
  );
}
