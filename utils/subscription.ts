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

export function getTierLabel(tier: SubscriptionTier): string {
  switch (tier) {
    case "gratis": return "Gratis";
    case "pro": return "Pro";
    case "enterprise": return "Enterprise";
  }
}
