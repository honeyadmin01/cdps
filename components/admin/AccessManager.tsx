"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Search,
  ShieldCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import UserActionDialog from "./UserActionDialog";
import { formatDate, roleLabel } from "./format";
import type { AdminUser, InternalAccessRow } from "./types";

type AccessKind = "admins" | "operators";

export default function AccessManager({
  initialAdmins,
  initialOperators,
}: {
  initialAdmins: InternalAccessRow[];
  initialOperators: InternalAccessRow[];
}) {
  const [tab, setTab] = useState<AccessKind>("admins");
  const [admins, setAdmins] = useState(initialAdmins);
  const [operators, setOperators] = useState(initialOperators);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<AdminUser[]>([]);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchDone, setSearchDone] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [removeTarget, setRemoveTarget] = useState<{ kind: AccessKind; row: InternalAccessRow } | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const rows = tab === "admins" ? admins : operators;
  const existingIds = new Set(rows.map((row) => row.user_id));

  async function refresh(kind: AccessKind) {
    const endpoint = kind === "admins" ? "/api/admin/platform-admins" : "/api/admin/billing-operators";
    const response = await fetch(endpoint, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Gagal memuat daftar akses.");
    if (kind === "admins") setAdmins(Array.isArray(data.admins) ? data.admins : []);
    else setOperators(Array.isArray(data.operators) ? data.operators : []);
  }

  async function searchAccounts(event: React.FormEvent) {
    event.preventDefault();
    const q = search.trim();
    if (!q) {
      setSearchError("Masukkan nama atau email akun yang ingin dicari.");
      return;
    }
    setSearchBusy(true);
    setSearchError("");
    setSearchDone(false);
    setActionError("");
    setNotice("");
    try {
      const params = new URLSearchParams({ q, per_page: "10" });
      const response = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Pencarian gagal.");
      setResults(Array.isArray(data.users) ? data.users : []);
      setSearchDone(true);
    } catch (cause) {
      setSearchError(cause instanceof Error ? cause.message : "Pencarian gagal.");
    } finally {
      setSearchBusy(false);
    }
  }

  async function addAccess(user: AdminUser) {
    if (actionId) return;
    const kind = tab;
    setActionId(user.id);
    setActionError("");
    setNotice("");
    try {
      const endpoint = kind === "admins" ? "/api/admin/platform-admins" : "/api/admin/billing-operators";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal menambahkan akses.");
      setNotice(
        kind === "admins"
          ? `${user.nama} sekarang menjadi admin platform.`
          : `${user.nama} sekarang menjadi operator billing.`,
      );
      await refresh(kind);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Gagal menambahkan akses.");
    } finally {
      setActionId(null);
    }
  }

  async function confirmRemove() {
    if (!removeTarget || removeBusy) return;
    const { kind, row } = removeTarget;
    setRemoveBusy(true);
    setRemoveError("");
    try {
      const response =
        kind === "admins"
          ? await fetch(`/api/admin/platform-admins/${row.user_id}`, { method: "DELETE" })
          : await fetch(`/api/admin/billing-operators?user_id=${encodeURIComponent(row.user_id)}`, {
              method: "DELETE",
            });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal mencabut akses.");
      setRemoveTarget(null);
      setNotice(
        kind === "admins"
          ? `Akses admin platform ${row.nama ?? row.email ?? "pengguna"} dicabut.`
          : `Akses operator billing ${row.nama ?? row.email ?? "pengguna"} dicabut.`,
      );
      await refresh(kind);
    } catch (cause) {
      setRemoveError(cause instanceof Error ? cause.message : "Gagal mencabut akses.");
    } finally {
      setRemoveBusy(false);
    }
  }

  const addLabel = tab === "admins" ? "Tambah Admin" : "Tambah Operator";
  const entityLabel = tab === "admins" ? "admin platform" : "operator billing";
  const tabTitle = tab === "admins" ? "Admin Platform" : "Operator Billing";
  const tabDescription =
    tab === "admins"
      ? "Admin platform dapat membuka /admin dan mengelola akun pengguna lintas sekolah. Admin terakhir tidak dapat dicabut."
      : "Operator billing dapat membuka /pengelola/langganan untuk memverifikasi pembayaran Pro. Akses ini terpisah dari admin platform.";

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Admin Platform</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">Akses Admin</h1>
        <p className="mt-1 text-sm text-gray-500">
          Kelola siapa saja staf internal CDPS yang dapat membuka panel admin dan operasional billing.
        </p>
      </div>

      {notice && (
        <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 size={16} className="shrink-0" /> {notice}
        </div>
      )}
      {actionError && (
        <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0" /> {actionError}
        </div>
      )}

      <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
        <button
          type="button"
          onClick={() => {
            setTab("admins");
            setSearchError("");
            setSearchDone(false);
            setResults([]);
            setActionError("");
            setNotice("");
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
            tab === "admins" ? "bg-primary text-white" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <ShieldCheck size={16} /> Admin Platform
          <span className={`rounded-full px-1.5 text-[11px] ${tab === "admins" ? "bg-white/20" : "bg-gray-100"}`}>
            {admins.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("operators");
            setSearchError("");
            setSearchDone(false);
            setResults([]);
            setActionError("");
            setNotice("");
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
            tab === "operators" ? "bg-primary text-white" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <UserPlus size={16} /> Operator Billing
          <span className={`rounded-full px-1.5 text-[11px] ${tab === "operators" ? "bg-white/20" : "bg-gray-100"}`}>
            {operators.length}
          </span>
        </button>
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="text-lg font-bold text-gray-900">{tabTitle}</h2>
          <p className="mt-1 text-sm text-gray-500">{tabDescription}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-5 py-3 font-semibold">Akun</th>
                <th className="px-5 py-3 font-semibold">Peran</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Sejak</th>
                <th className="px-5 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((row) => {
                const isLastAdmin = tab === "admins" && admins.length <= 1;
                const disableRemove = row.is_self || isLastAdmin;
                return (
                  <tr key={row.user_id} className="hover:bg-gray-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={row.nama ?? row.email ?? "?"} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="max-w-[200px] truncate font-semibold text-gray-900">
                              {row.nama ?? "Tanpa nama"}
                            </span>
                            {row.is_self && (
                              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">
                                Anda
                              </span>
                            )}
                          </div>
                          <div className="max-w-[240px] truncate text-xs text-gray-500">
                            {row.email ?? "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{roleLabel(row.role)}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          row.is_active === false ? "bg-gray-100 text-gray-500" : "bg-green-50 text-green-700"
                        }`}
                      >
                        {row.is_active === false ? "Nonaktif" : "Aktif"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-gray-500">
                      {row.created_at ? formatDate(row.created_at) : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={disableRemove}
                        onClick={() => {
                          setRemoveError("");
                          setRemoveTarget({ kind: tab, row });
                        }}
                        title={
                          row.is_self
                            ? "Tidak dapat mencabut akses sendiri"
                            : isLastAdmin
                              ? "Admin platform terakhir tidak dapat dicabut"
                              : `Cabut akses ${entityLabel}`
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
                      >
                        <UserX size={14} /> Cabut
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-gray-400">
                    Belum ada akun dengan akses ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900">Tambah {tabTitle}</h2>
        <p className="mt-1 text-sm text-gray-500">
          Cari akun pengguna yang sudah terdaftar, lalu berikan akses {entityLabel}. Akun harus
          berstatus aktif untuk dapat menggunakan aksesnya.
        </p>

        <form onSubmit={searchAccounts} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau email akun..."
              aria-label="Cari akun pengguna"
              maxLength={100}
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            type="submit"
            disabled={searchBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-light disabled:opacity-50"
          >
            {searchBusy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Cari Akun
          </button>
        </form>

        {searchError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {searchError}
          </p>
        )}

        {searchDone && !searchError && (
          <div className="mt-4 space-y-2">
            {!results.length ? (
              <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
                Tidak ada akun yang cocok dengan pencarian.
              </p>
            ) : (
              results.map((user) => {
                const already = existingIds.has(user.id);
                return (
                  <article
                    key={user.id}
                    className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={user.nama} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-gray-900">{user.nama}</span>
                          {!user.is_active && (
                            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                              Nonaktif
                            </span>
                          )}
                          {already && (
                            <span className="rounded-full bg-primary-pale px-2 py-0.5 text-[10px] font-bold text-primary">
                              Sudah terdaftar
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-gray-500">
                          {user.email ?? "—"} · {roleLabel(user.role)}
                          {user.school ? ` · ${user.school.name}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={already || actionId !== null}
                      onClick={() => void addAccess(user)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                    >
                      {actionId === user.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <UserPlus size={14} />
                      )}
                      {already ? "Sudah terdaftar" : addLabel}
                    </button>
                  </article>
                );
              })
            )}
          </div>
        )}
      </section>

      <UserActionDialog
        open={removeTarget !== null}
        title={removeTarget?.kind === "admins" ? "Cabut akses admin platform?" : "Cabut akses operator billing?"}
        description={
          removeTarget
            ? `Akses ${removeTarget.kind === "admins" ? "admin platform" : "operator billing"} untuk ${
                removeTarget.row.nama ?? removeTarget.row.email ?? "pengguna ini"
              } akan dicabut. Akun dan datanya tidak dihapus.`
            : ""
        }
        confirmLabel="Cabut Akses"
        tone="danger"
        busy={removeBusy}
        error={removeError}
        onClose={() => {
          if (!removeBusy) {
            setRemoveTarget(null);
            setRemoveError("");
          }
        }}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}
