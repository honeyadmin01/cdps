"use client";

import { useRef, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import UserFilters, {
  EMPTY_USER_FILTERS,
  type UserFilterValues,
} from "./UserFilters";
import UserTable from "./UserTable";
import type { AdminSchoolOption, AdminUser } from "./types";

export default function UsersClient({
  initialUsers,
  initialTotal,
  initialPage,
  initialPerPage,
  schools,
  initialFilters,
}: {
  initialUsers: AdminUser[];
  initialTotal: number;
  initialPage: number;
  initialPerPage: number;
  schools: AdminSchoolOption[];
  initialFilters: UserFilterValues;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [perPage] = useState(initialPerPage);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestSeq = useRef(0);

  function buildQuery(nextFilters: UserFilterValues, nextPage: number) {
    const params = new URLSearchParams();
    if (nextFilters.q.trim()) params.set("q", nextFilters.q.trim());
    if (nextFilters.school) params.set("school", nextFilters.school);
    if (nextFilters.role) params.set("role", nextFilters.role);
    if (nextFilters.status) params.set("status", nextFilters.status);
    if (nextFilters.subscription) params.set("subscription_status", nextFilters.subscription);
    params.set("page", String(nextPage));
    params.set("per_page", String(perPage));
    return params;
  }

  async function load(nextFilters: UserFilterValues, nextPage: number) {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError("");
    try {
      const params = buildQuery(nextFilters, nextPage);
      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (seq !== requestSeq.current) return;
      if (!response.ok) throw new Error(data.error || "Gagal memuat pengguna.");
      setUsers(Array.isArray(data.users) ? data.users : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
      setPage(typeof data.page === "number" ? data.page : nextPage);
      setFilters(nextFilters);
      const query = params.toString();
      window.history.replaceState(null, "", `/admin/pengguna${query ? `?${query}` : ""}`);
    } catch (cause) {
      if (seq !== requestSeq.current) return;
      setError(cause instanceof Error ? cause.message : "Gagal memuat pengguna.");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const start = total === 0 ? 0 : (page - 1) * perPage + 1;
  const end = Math.min(total, page * perPage);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Admin Platform</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">Pengguna</h1>
          <p className="mt-1 text-sm text-gray-500">
            Kelola akun pengguna dari seluruh sekolah di CDPS.
          </p>
        </div>
        <span className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600">
          {total} pengguna
        </span>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-4 sm:p-5">
          <UserFilters
            key={JSON.stringify(filters)}
            schools={schools}
            value={filters}
            loading={loading}
            onApply={(next) => void load(next, 1)}
            onReset={() => void load(EMPTY_USER_FILTERS, 1)}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-5"
          >
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </div>
        )}

        <div className={`relative ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          {loading && (
            <div className="absolute right-4 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-primary shadow-sm">
              <Loader2 size={13} className="animate-spin" /> Memuat...
            </div>
          )}
          <UserTable users={users} />
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span>
            {total === 0 ? "Tidak ada data" : `Menampilkan ${start}–${end} dari ${total}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => void load(filters, page - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} /> Sebelumnya
            </button>
            <span className="px-1 text-xs font-semibold text-gray-500">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => void load(filters, page + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
