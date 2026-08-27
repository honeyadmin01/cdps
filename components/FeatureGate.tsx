"use client";

import { Lock, ArrowRight, Crown } from "lucide-react";
import { hasFeature, type Subscription, TIER_FEATURES } from "@/utils/subscription";

interface FeatureGateProps {
  feature: string;
  tier: string | null;
  children: React.ReactNode;
}

const FEATURE_META: Record<string, { name: string; requiredTier: string }> = {
  laporan_triwulan: { name: "Laporan Triwulan", requiredTier: "Pro" },
  notifikasi_wa: { name: "Notifikasi WhatsApp", requiredTier: "Pro" },
  live_cctv: { name: "Live CCTV", requiredTier: "Pro" },
  multi_guru_kelas: { name: "Multi Guru & Kelas", requiredTier: "Pro" },
  absensi_geofence: { name: "Absensi Guru (Geofence)", requiredTier: "Enterprise" },
  sso_branding: { name: "SSO & Branding Khusus", requiredTier: "Enterprise" },
};

function tierFromName(tier: string | null): Subscription | null {
  if (!tier || tier === "gratis") return { id: "", school_id: "", tier: "gratis", status: "active", max_students: 5, max_teachers: 3, features: TIER_FEATURES.gratis, started_at: null, expires_at: null };
  if (tier === "pro") return { id: "", school_id: "", tier: "pro", status: "active", max_students: 50, max_teachers: 20, features: TIER_FEATURES.pro, started_at: null, expires_at: null };
  if (tier === "enterprise") return { id: "", school_id: "", tier: "enterprise", status: "active", max_students: 999999, max_teachers: 999999, features: TIER_FEATURES.enterprise, started_at: null, expires_at: null };
  return null;
}

export default function FeatureGate({ feature, tier, children }: FeatureGateProps) {
  const sub = tierFromName(tier);
  if (hasFeature(sub, feature)) {
    return <>{children}</>;
  }

  const meta = FEATURE_META[feature] ?? { name: feature, requiredTier: "Pro" };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
      <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
        <Lock size={24} className="text-gray-400" />
      </div>
      <h3 className="font-bold text-gray-900 mb-1">{meta.name}</h3>
      <p className="text-sm text-gray-500 mb-4">
        Fitur ini membutuhkan paket <span className="font-semibold text-primary">{meta.requiredTier}</span>
      </p>
      <a
        href="mailto:cdps@lumizo.my.id?subject=Upgrade%20ke%20Paket%20Pro"
        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-light text-white text-sm font-bold px-6 py-2.5 rounded-xl transition-all"
      >
        <Crown size={16} />
        Upgrade Sekarang
        <ArrowRight size={14} />
      </a>
    </div>
  );
}

export { FEATURE_META };
