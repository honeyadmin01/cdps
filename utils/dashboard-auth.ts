import { createClient } from "./supabase/server";
import { redirect } from "next/navigation";
import { effectiveSubscription, type Subscription } from "./subscription";

type ProfileRow = {
  id: string;
  nama: string;
  role: string;
  is_active: boolean;
  school_id: string | null;
  schools: { name: string; subscriptions?: Subscription | Subscription[] | null } | null;
};

export async function getDashboardAuth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Single round-trip: profile + school name + subscription together
  // (was: 1 auth call + 2 sequential selects).
  const { data, error } = await supabase
    .from("profiles")
    .select("*, schools(name, subscriptions(*))")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;

  const row = data as ProfileRow | null;
  if (row && (!row.is_active || row.role === "orang_tua")) redirect("/login?error=Akses+dashboard+dibatasi");
  if (row && row.role === "admin_website") redirect("/admin");
  if (!row || !row.school_id) redirect("/onboarding");

  const school = row.schools;
  const embedded = school?.subscriptions;
  // PostgREST returns an object for a 1:1 embed, an array for 1:many.
  const subscription = Array.isArray(embedded) ? embedded[0] ?? null : embedded ?? null;

  return {
    supabase,
    user,
    // Strip embedded subscription rows so the profile prop stays lean.
    profile: { ...row, schools: school ? { name: school.name } : null },
    schoolId: row.school_id,
    subscription: effectiveSubscription(subscription),
  };
}
