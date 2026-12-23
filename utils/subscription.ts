import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export type SubscriptionTier = "gratis" | "pro" | "enterprise";
export type SubscriptionStatus = "trial" | "active" | "expired" | "cancelled";

export interface Subscription {
  id: string;
  school_id: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  max_students: number;
  max_teachers: number;
  features: string[];
  started_at: string | null;
  expires_at: string | null;
}

export const TIER_FEATURES: Record<SubscriptionTier, string[]> = {
  gratis: ["daily_report", "portofolio", "laporan"],
  pro: ["daily_report", "portofolio", "laporan", "laporan_triwulan", "notifikasi_wa", "multi_guru_kelas", "live_cctv"],
  enterprise: ["daily_report", "portofolio", "laporan", "laporan_triwulan", "notifikasi_wa", "multi_guru_kelas", "live_cctv", "absensi_geofence", "sso_branding"],
};

export const TIER_LIMITS: Record<SubscriptionTier, { max_students: number; max_teachers: number }> = {
  gratis: { max_students: 5, max_teachers: 3 },
  pro: { max_students: 50, max_teachers: 20 },
  enterprise: { max_students: 999999, max_teachers: 999999 },
};

export async function getSubscription(schoolId: string): Promise<Subscription | null> {
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("school_id", schoolId)
    .single();
  return data;
}

export async function getSubscriptionForToken(access_token: string, refresh_token: string, schoolId: string): Promise<Subscription | null> {
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  await supabase.auth.setSession({ access_token, refresh_token });
  const { data } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("school_id", schoolId)
    .single();
  return data;
}

export function effectiveSubscription(sub: Subscription | null): Subscription | null {
  if (!sub) return null;
  const expired = sub.expires_at !== null && Date.parse(sub.expires_at) <= Date.now();
  if (sub.status === "cancelled" || sub.status === "expired" || expired) {
    return { ...sub, tier: "gratis", status: sub.status === "cancelled" ? "cancelled" : "expired",
      ...TIER_LIMITS.gratis, features: TIER_FEATURES.gratis };
  }
  return sub;
}

export function hasFeature(sub: Subscription | null, feature: string): boolean {
  return (effectiveSubscription(sub)?.features ?? TIER_FEATURES.gratis).includes(feature);
}

export function canAddStudent(sub: Subscription | null, currentCount: number): boolean {
  return currentCount < (effectiveSubscription(sub)?.max_students ?? TIER_LIMITS.gratis.max_students);
}

export function canAddTeacher(sub: Subscription | null, currentCount: number): boolean {
  return currentCount < (effectiveSubscription(sub)?.max_teachers ?? TIER_LIMITS.gratis.max_teachers);
}

export function getTierLabel(tier: SubscriptionTier): string {
  switch (tier) {
    case "gratis": return "Gratis";
    case "pro": return "Pro";
    case "enterprise": return "Enterprise";
  }
}

export function getTierBadgeColor(tier: SubscriptionTier): string {
  switch (tier) {
    case "gratis": return "bg-gray-100 text-gray-600";
    case "pro": return "bg-blue-100 text-blue-600";
    case "enterprise": return "bg-purple-100 text-purple-600";
  }
}
