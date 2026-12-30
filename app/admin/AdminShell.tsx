"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  History,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";

const NAV = [
  { href: "/admin/pengguna", label: "Pengguna", icon: Users },
  { href: "/admin/akses", label: "Akses Admin", icon: ShieldCheck },
  { href: "/admin/audit", label: "Audit Log", icon: History },
];

export default function AdminShell({
  profile,
  isBillingOperator,
  children,
}: {
  profile: { nama: string; email: string | null; role: string };
  isBillingOperator: boolean;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const { createClient } = await import("@/utils/supabase/client");
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const initials = profile.nama
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-gray-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 border-r border-gray-100 bg-white transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 p-4">
          <div>
            <Logo size="sm" />
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
              Admin Platform
            </p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="text-gray-400 hover:text-gray-600 lg:hidden"
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="h-[calc(100%-4.5rem)] space-y-1 overflow-y-auto p-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-primary-pale text-primary"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}

          {isBillingOperator && (
            <Link
              href="/pengelola/langganan"
              className="mt-4 flex items-center gap-3 rounded-xl border border-gray-100 px-3 py-2.5 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50 hover:text-gray-900"
            >
              <CreditCard size={18} />
              Operasional Billing
            </Link>
          )}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-100 bg-white p-3">
          <div className="mb-2 flex items-center gap-3 px-3 py-2">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-light text-xs font-bold text-white">
              {initials || "A"}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-gray-900">{profile.nama}</div>
              <div className="truncate text-xs text-gray-400">{profile.email ?? profile.role}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-500 transition-all hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
            Keluar
          </button>
        </div>
      </aside>

      <div className="lg:ml-64">
        <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between px-4 sm:px-6">
            <button
              onClick={() => setSidebarOpen(true)}
              className="text-gray-500 hover:text-gray-700 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu size={20} />
            </button>
            <p className="ml-auto text-xs font-medium text-gray-400">
              Panel internal CDPS · hanya untuk admin platform
            </p>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
