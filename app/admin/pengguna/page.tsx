import { getPlatformAdminPageAuth } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { parseUserListQuery } from "@/utils/admin-users";
import { listAdminUsers, searchAdminSchools } from "@/utils/admin-data";
import UsersClient from "@/components/admin/UsersClient";
import type { UserFilterValues } from "@/components/admin/UserFilters";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toSearchParams(raw: Record<string, string | string[] | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && typeof value[0] === "string") params.set(key, value[0]);
  }
  return params;
}

export default async function AdminUsersPage({ searchParams }: PageProps) {
  await getPlatformAdminPageAuth();

  const rawParams = toSearchParams(await searchParams);
  let query;
  try {
    query = parseUserListQuery(rawParams);
  } catch {
    query = parseUserListQuery(new URLSearchParams());
  }

  const admin = createAdminClient();
  const [{ users, total }, schools] = await Promise.all([
    listAdminUsers(admin, query),
    searchAdminSchools(admin),
  ]);

  const initialFilters: UserFilterValues = {
    q: query.q ?? "",
    school: query.schoolId ?? "",
    role: query.role ?? "",
    status: query.isActive === true ? "active" : query.isActive === false ? "inactive" : "",
    subscription: query.subscriptionStatus ?? "",
  };

  return (
    <UsersClient
      initialUsers={users}
      initialTotal={total}
      initialPage={query.page}
      initialPerPage={query.perPage}
      schools={schools}
      initialFilters={initialFilters}
    />
  );
}
