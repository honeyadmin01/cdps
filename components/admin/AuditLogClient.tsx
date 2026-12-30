"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  History,
  Loader2,
  Search,
  X,
} from "lucide-react";
import {
  AUDIT_ACTION_OPTIONS,
  auditActionLabel,
  formatAuditDetails,
  formatDateTime,
} from "./format";
import type { AdminAuditEntry, AdminUser } from "./types";

type TargetUser = {
  id: string;
  nama: string | null;
  email: string | null;
};

function actionTone(action: string): string {
  if (action.includes("deactivated") || action.includes("removed")) {
    return "bg-red-50 text-red-700";
  }
  if (action.includes("activated") || action.includes("added")) {
    return "bg-green-50 text-green-700";
  }
  if (action.includes("password")) {
    return "bg-blue-50 text-blue-700";
  }
  return "bg-primary-pale text-primary";
}

export default function AuditLogClient({
  initialEntries,
  initialTotal,
  initialPage,
  initialPerPage,
  initialAction,
  initialTargetUser,
}: {
  initialEntries: AdminAuditEntry[];
  initialTotal: number;
  initialPage: number;
  initialPerPage: number;
  initialAction: string;
  initialTargetUser: TargetUser | null;
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [perPage] = useState(initialPerPage);
  const [action, setAction] = useState(initialAction);
  const [targetUser, setTargetUser] = useState<TargetUser | null>(initialTargetUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchDone, setSearchDone] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchResults, setSearchResults] = useState<AdminUser[]>([]);

  const requestSeq = useRef(0);

  async function load(nextAction: string, nextTargetId: string, nextPage: number) {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (nextAction) params.set("action", nextAction);
      if (nextTargetId) params.set("target_user_id", nextTargetId);
      params.set("page", String(nextPage));
      params.set("per_page", String(perPage));

      const response = await fetch(`/api/admin/audit?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (seq !== requestSeq.current) return;
      if (!response.ok) throw new Error(data.error || "Gagal memuat audit log.");

      setEntries(Array.isArray(data.entries) ? data.entries : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
      setPage(typeof data.page === "number" ? data.page : nextPage);
      setAction(nextAction);
      const query = params.toString();
      window.history.replaceState(null, "", `/admin/audit${query ? `?${query}` : ""}`);
    } catch (cause) {
      if (seq !== requestSeq.current) return;
      setError(cause instanceof Error ? cause.message : "Gagal memuat audit log.");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }

  async function searchTarget(event: React.FormEvent) {
    event.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchError("Masukkan nama atau email pengguna yang ingin difilter.");
      return;
    }
    setSearchBusy(true);
    setSearchError("");
    setSearchDone(false);
    try {
      const params = new URLSearchParams({ q, per_page: "6" });
      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Pencarian pengguna gagal.");
      setSearchResults(Array.isArray(data.users) ? data.users : []);
      setSearchDone(true);
    } catch (cause) {
      setSearchError(cause instanceof Error ? cause.message : "Pencarian pengguna gagal.");
    } finally {
      setSearchBusy(false);
    }
  }

  function selectTarget(user: AdminUser) {
    const nextTarget: TargetUser = { id: user.id, nama: user.nama, email: user.email };
    setTargetUser(nextTarget);
    setSearchResults([]);
    setSearchDone(false);
    setSearchQuery("");
    setSearchError("");
    void load(action, nextTarget.id, 1);
  }

  function clearTarget() {
    setTargetUser(null);
    setSearchResults([]);
    setSearchDone(false);
    setSearchError("");
    void load(action, "", 1);
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const start = total === 0 ? 0 : (page - 1) * perPage + 1;
  const end = Math.min(total, page * perPage);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Admin Platform</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">Audit Log</h1>
          <p className="mt-1 text-sm text-gray-500">
            Riwayat seluruh tindakan admin terhadap pengguna dan akses internal.
          </p>
        </div>
        <span className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600">
          {total} tindakan
        </span>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="space-y-4 border-b border-gray-100 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(200px,240px)_minmax(0,1fr)]">
            <div>
              <label
                htmlFor="audit-action-filter"
                className="mb-1.5 block text-xs font-semibold text-gray-500"
              >
                Jenis tindakan
              </label>
              <select
                id="audit-action-filter"
                value={action}
                disabled={loading}
                onChange={(event) => void load(event.target.value, targetUser?.id ?? "", 1)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              >
                <option value="">Semua tindakan</option>
                {AUDIT_ACTION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-gray-500">
                Filter pengguna target
              </span>
              {targetUser ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary-pale px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-primary">
                      {targetUser.nama ?? "Tanpa nama"}
                    </p>
                    <p className="truncate text-xs text-primary/70">{targetUser.email ?? "—"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={clearTarget}
                    disabled={loading}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-primary transition-colors hover:bg-white/70 disabled:opacity-50"
                  >
                    <X size={13} /> Hapus filter
                  </button>
                </div>
              ) : (
                <form onSubmit={searchTarget} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-300"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Cari nama atau email pengguna..."
                      aria-label="Cari pengguna target"
                      maxLength={100}
                      className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchBusy}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                  >
                    {searchBusy ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Filter size={15} />
                    )}
                    Cari
                  </button>
                </form>
              )}
            </div>
          </div>

          {searchError && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {searchError}
            </p>
          )}

          {searchDone && !searchError && !targetUser && (
            <div className="space-y-2">
              {!searchResults.length ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
                  Tidak ada pengguna yang cocok dengan pencarian.
                </p>
              ) : (
                searchResults.map((user) => (
                  <article
                    key={user.id}
                    className="flex flex-col gap-2 rounded-xl border border-gray-100 bg-gray-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">{user.nama}</p>
                      <p className="truncate text-xs text-gray-500">{user.email ?? "—"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTarget(user)}
                      className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-primary-light"
                    >
                      Pilih pengguna
                    </button>
                  </article>
                ))
              )}
            </div>
          )}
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

          {!entries.length ? (
            <div className="px-5 py-12 text-center">
              <History size={28} className="mx-auto text-gray-200" />
              <p className="mt-3 text-sm font-semibold text-gray-700">
                Belum ada tindakan admin yang tercatat
              </p>
              <p className="mt-1 text-sm text-gray-400">
                Coba hapus filter atau lakukan tindakan dari halaman pengguna.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-5 py-3 font-semibold">Waktu</th>
                      <th className="px-5 py-3 font-semibold">Pelaku</th>
                      <th className="px-5 py-3 font-semibold">Tindakan</th>
                      <th className="px-5 py-3 font-semibold">Target</th>
                      <th className="px-5 py-3 font-semibold">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 align-top">
                    {entries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-gray-50/60">
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-gray-500">
                          {formatDateTime(entry.created_at)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="max-w-[180px] truncate font-semibold text-gray-900">
                            {entry.actor_nama ?? entry.actor_email ?? "Admin"}
                          </div>
                          <div className="max-w-[200px] truncate text-xs text-gray-500">
                            {entry.actor_email ?? "—"}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${actionTone(
                              entry.action,
                            )}`}
                          >
                            {auditActionLabel(entry.action)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {entry.target_user_id ? (
                            <Link
                              href={`/admin/pengguna/${entry.target_user_id}`}
                              className="block max-w-[180px]"
                            >
                              <span className="block truncate font-semibold text-primary hover:underline">
                                {entry.target_nama ?? entry.target_email ?? "Pengguna"}
                              </span>
                              <span className="block truncate text-xs text-gray-500">
                                {entry.target_email ?? entry.target_user_id}
                              </span>
                            </Link>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="max-w-[280px] whitespace-normal break-words text-xs leading-5 text-gray-500">
                            {formatAuditDetails(entry.details)}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-gray-100 md:hidden">
                {entries.map((entry) => (
                  <article key={entry.id} className="space-y-2.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${actionTone(
                          entry.action,
                        )}`}
                      >
                        {auditActionLabel(entry.action)}
                      </span>
                      <time className="text-xs text-gray-400">
                        {formatDateTime(entry.created_at)}
                      </time>
                    </div>
                    <div className="grid gap-1.5 text-xs">
                      <p className="text-gray-500">
                        <span className="font-semibold text-gray-700">Pelaku:</span>{" "}
                        {entry.actor_nama ?? entry.actor_email ?? "Admin"}
                        {entry.actor_email ? ` (${entry.actor_email})` : ""}
                      </p>
                      <p className="text-gray-500">
                        <span className="font-semibold text-gray-700">Target:</span>{" "}
                        {entry.target_user_id ? (
                          <Link
                            href={`/admin/pengguna/${entry.target_user_id}`}
                            className="font-semibold text-primary hover:underline"
                          >
                            {entry.target_nama ?? entry.target_email ?? "Pengguna"}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </p>
                      <p className="break-words leading-5 text-gray-500">
                        <span className="font-semibold text-gray-700">Detail:</span>{" "}
                        {formatAuditDetails(entry.details)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span>
            {total === 0 ? "Tidak ada data" : `Menampilkan ${start}–${end} dari ${total}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => void load(action, targetUser?.id ?? "", page - 1)}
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
              onClick={() => void load(action, targetUser?.id ?? "", page + 1)}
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
