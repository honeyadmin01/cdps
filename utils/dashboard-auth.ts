import { createClient } from "./supabase/server";
import { redirect } from "next/navigation";
import { effectiveSubscription, type Subscription } from "./subscription";

export async function getDashboardAuth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*, schools(name)")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (profile && (!profile.is_active || profile.role === "orang_tua")) redirect("/login?error=Akses+dashboard+dibatasi");
  if (!profile?.school_id) redirect("/onboarding");

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("school_id", profile.school_id)
    .single();

  return { supabase, user, profile, schoolId: profile.school_id, subscription: effectiveSubscription(subscription as Subscription | null) };
}
