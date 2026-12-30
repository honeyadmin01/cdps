"use client";

import { useState } from "react";
import { Filter, Search } from "lucide-react";
import type { AdminSchoolOption } from "./types";

export type UserFilterValues = {
  q: string;
  school: string;
  role: string;
  status: string;
  subscription: string;
};

export const EMPTY_USER_FILTERS: UserFilterValues = {
  q: "",
  school: "",
  role: "",
  status: "",
  subscription: "",
};

export default function UserFilters({
  schools,
  value,
  loading = false,
  onApply,
  onReset,
}: {
  schools: AdminSchoolOption[];
  value: UserFilterValues;
  loading?: boolean;
  onApply: (filters: UserFilterValues) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<UserFilterValues>(value);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_repeat(4,minmax(130px,1fr))_auto]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
          <input
            type="search"
            value={draft.q}
            onChange={(event) => setDraft((prev) => ({ ...prev, q: event.target.value }))}
            placeholder="Cari nama atau email..."
            aria-label="Cari nama atau email"
            maxLength={100}
            className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <select
          value={draft.school}
          onChange={(event) => setDraft((prev) => ({ ...prev, school: event.target.value }))}
          aria-label="Filter sekolah"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">Semua sekolah</option>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name}
            </option>
          ))}
        </select>

        <select
          value={draft.role}
          onChange={(event) => setDraft((prev) => ({ ...prev, role: event.target.value }))}
          aria-label="Filter peran"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">Semua peran</option>
          <option value="admin">Admin sekolah</option>
          <option value="guru">Guru</option>
          <option value="orang_tua">Orang tua</option>
          <option value="admin_website">Admin website</option>
        </select>

        <select
          value={draft.status}
          onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value }))}
          aria-label="Filter status akun"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">Semua status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>

        <select
          value={draft.subscription}
          onChange={(event) => setDraft((prev) => ({ ...prev, subscription: event.target.value }))}
          aria-label="Filter langganan sekolah"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">Semua langganan</option>
          <option value="trial">Trial</option>
          <option value="active">Aktif</option>
          <option value="expired">Kedaluwarsa</option>
          <option value="cancelled">Dibatalkan</option>
        </select>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary-light disabled:opacity-50"
          >
            <Filter size={15} />
            Terapkan
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setDraft(EMPTY_USER_FILTERS);
              onReset();
            }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-semibold text-gray-500 transition-all hover:bg-gray-50 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
