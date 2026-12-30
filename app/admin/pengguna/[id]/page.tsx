import { notFound } from "next/navigation";
import { getPlatformAdminPageAuth } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { isUuid } from "@/utils/admin-users";
import { getAdminUserDetail } from "@/utils/admin-data";
import UserDetailClient from "@/components/admin/UserDetailClient";
import type { AdminUserDetailPayload } from "@/components/admin/types";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await getPlatformAdminPageAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const admin = createAdminClient();
  const detail = await getAdminUserDetail(admin, id);
  if (!detail) notFound();

  return (
    <UserDetailClient
      initialDetail={detail as AdminUserDetailPayload}
      isSelf={auth.user.id === id}
    />
  );
}
