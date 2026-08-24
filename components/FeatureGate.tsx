"use client";

import { Lock, ArrowRight, Crown } from "lucide-react";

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

const FREE_FEATURES = ["daily_report", "portofolio", "laporan"];

function hasAccess(tier: string | null, feature: string): boolean {
  if (!tier || tier === "gratis") return FREE_FEATURES.includes(feature);
  if (tier === "pro") return [...FREE_FEATURES, "laporan_triwulan", "notifikasi_wa", "multi_guru_kelas", "live_cctv"].includes(feature);
  if (tier === "enterprise") return true;
  return FREE_FEATURES.includes(feature);
}

export default function FeatureGate({ feature, tier, children }: FeatureGateProps) {
  if (hasAccess(tier, feature)) {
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

export { hasAccess, FEATURE_META };
