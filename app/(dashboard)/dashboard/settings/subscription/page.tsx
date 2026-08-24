"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { CreditCard, Check, Lock, ArrowRight } from "lucide-react";
import { TIER_FEATURES, getTierLabel } from "@/utils/subscription";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Subscription {
  id: string;
  tier: string;
  status: string;
  max_students: number;
  max_teachers: number;
  features: string[];
  started_at: string | null;
  expires_at: string | null;
}

const PLANS = [
  {
    tier: "gratis",
    name: "Gratis",
    price: "Rp 0",
    period: "selamanya",
    description: "Coba fitur dasar CDPS tanpa biaya.",
    features: ["Maksimal 5 siswa", "Daily report harian", "Portofolio digital", "Akses orang tua via HP", "Dukungan email"],
    highlight: false,
  },
  {
    tier: "pro",
    name: "Pro",
    price: "Rp 199.000",
    period: "/bulan",
    description: "Fitur lengkap untuk sekolah dengan kebutuhan lebih besar.",
    features: ["Maksimal 50 siswa", "Semua fitur Gratis", "Laporan triwulan otomatis", "Notifikasi WhatsApp", "Multi guru & kelas", "Live CCTV", "Dukungan prioritas"],
    highlight: true,
  },
  {
    tier: "enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "Solusi khusus untuk yayasan atau dinas pendidikan.",
    features: ["Siswa tidak terbatas", "Semua fitur Pro", "Absensi guru (geofence)", "SSO & branding khusus", "Dedicated support"],
    highlight: false,
  },
];

export default function SubscriptionPage() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [studentCount, setStudentCount] = useState(0);

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!profile?.school_id) return;

    const [subRes, siswaRes] = await Promise.all([
      supabase.from("subscriptions").select("*").eq("school_id", profile.school_id).single(),
      supabase.from("students").select("*", { count: "exact", head: true }).eq("school_id", profile.school_id),
    ]);

    if (subRes.data) setSubscription(subRes.data);
    setStudentCount(siswaRes.count ?? 0);
    setLoading(false);
  }

  const currentTier = subscription?.tier ?? "gratis";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <CreditCard size={24} />
          Paket & Langganan
        </h1>
        <p className="text-gray-500 text-sm mt-1">Kelola paket langganan sekolah Anda</p>
      </div>

      {subscription && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-gray-900">Paket Saat Ini</h2>
              <p className="text-sm text-gray-500">Status langganan Anda</p>
            </div>
            <span className={`text-sm font-bold px-4 py-2 rounded-full ${
              currentTier === "pro" ? "bg-blue-100 text-blue-700" :
              currentTier === "enterprise" ? "bg-purple-100 text-purple-700" :
              "bg-gray-100 text-gray-600"
            }`}>
              {getTierLabel(currentTier as any)}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Status</div>
              <div className="text-sm font-semibold text-gray-900 capitalize">{subscription.status}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Siswa</div>
              <div className="text-sm font-semibold text-gray-900">{studentCount} / {subscription.max_students}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Guru</div>
              <div className="text-sm font-semibold text-gray-900">Maks {subscription.max_teachers}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Berlaku Hingga</div>
              <div className="text-sm font-semibold text-gray-900">
                {subscription.expires_at
                  ? new Date(subscription.expires_at).toLocaleDateString("id-ID")
                  : "Selamanya"}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map(plan => {
          const isActive = currentTier === plan.tier;
          const isLocked = PLANS.findIndex(p => p.tier === plan.tier) > PLANS.findIndex(p => p.tier === currentTier);

          return (
            <div
              key={plan.tier}
              className={`bg-white rounded-2xl border-2 shadow-sm p-6 relative ${
                plan.highlight ? "border-primary" : "border-gray-100"
              } ${isActive ? "ring-2 ring-primary/20" : ""}`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full">
                  PALING POPULER
                </div>
              )}
              {isActive && (
                <div className="absolute -top-3 right-4 bg-green-500 text-white text-[10px] font-bold px-3 py-1 rounded-full">
                  AKTIF
                </div>
              )}

              <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
              <div className="mt-2 mb-4">
                <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                <span className="text-sm text-gray-400">{plan.period}</span>
              </div>
              <p className="text-sm text-gray-500 mb-6">{plan.description}</p>

              <ul className="space-y-2.5 mb-6">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <Check size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              {isActive ? (
                <div className="w-full text-center py-2.5 text-sm font-medium text-primary bg-primary/5 rounded-xl">
                  Paket Aktif
                </div>
              ) : isLocked ? (
                <a
                  href="mailto:cdps@lumizo.my.id"
                  className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-bold text-white bg-primary hover:bg-primary-light rounded-xl transition-all"
                >
                  Hubungi Kami <ArrowRight size={14} />
                </a>
              ) : (
                <a
                  href="mailto:cdps@lumizo.my.id"
                  className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-bold text-gray-600 border border-gray-200 hover:bg-gray-50 rounded-xl transition-all"
                >
                  Downgrade
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
