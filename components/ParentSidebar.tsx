"use client";

import { useEffect, useState } from "react";
import ParentLogout from "@/components/ParentLogout";

const ITEMS = [
  { id: "overview", label: "Ringkasan", icon: "⌂" },
  { id: "daily-report", label: "Laporan harian", icon: "▤" },
  { id: "portfolio", label: "Portofolio", icon: "▧" },
  { id: "messages", label: "Pesan sekolah", icon: "✉" },
];

export default function ParentSidebar({ parentName, childrenCount }: { parentName: string; childrenCount: number }) {
  const [active, setActive] = useState("overview");

  useEffect(() => {
    const update = () => setActive(window.location.hash.slice(1) || "overview");
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  return (
    <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-3 shadow-sm lg:sticky lg:top-6 lg:p-4">
      <div className="mb-3 hidden items-center gap-3 px-2 py-2 lg:flex">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-xs font-bold text-white">CD</span>
        <div><p className="text-sm font-bold text-gray-900">Portal Orang Tua</p><p className="text-[11px] text-gray-500">CDPS</p></div>
      </div>
      <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[.16em] text-gray-400 lg:block">Menu</p>
      <nav aria-label="Menu portal orang tua" className="flex gap-1 overflow-x-auto lg:flex-col">
        {ITEMS.map((item) => <a key={item.id} href={`#${item.id}`} onClick={() => setActive(item.id)} aria-current={active === item.id ? "page" : undefined}
          className={`flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition sm:text-sm lg:w-full ${active === item.id ? "bg-primary text-white" : "text-gray-600 hover:bg-gray-50 hover:text-primary"}`}>
          <span aria-hidden="true" className="grid h-6 w-6 place-items-center text-base">{item.icon}</span>{item.label}
        </a>)}
      </nav>
      <div className="mt-4 hidden rounded-xl bg-[#F8F9FC] p-3 lg:block">
        <p className="text-[10px] text-gray-500">Akun</p><p className="mt-0.5 truncate text-sm font-semibold text-gray-800">{parentName}</p>
        <p className="mt-1 text-[11px] text-gray-500">{childrenCount} anak tertaut</p>
      </div>
      <div className="mt-3 hidden border-t border-gray-100 pt-3 lg:block"><ParentLogout className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-500 transition hover:bg-red-50 hover:text-red-700"><span aria-hidden="true" className="grid h-6 w-6 place-items-center text-base">↪</span>Keluar</ParentLogout></div>
      <div className="mt-3 flex justify-end border-t border-gray-100 pt-3 lg:hidden"><ParentLogout className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-red-50 hover:text-red-700">Keluar</ParentLogout></div>
    </aside>
  );
}
