"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  UserCheck,
  UserX,
} from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import UserActionDialog from "./UserActionDialog";
import UserEditForm from "./UserEditForm";
import {
  auditActionLabel,
  firstEmbed,
  formatAuditDetails,
  formatDate,
  formatDateTime,
  roleLabel,
  subscriptionLabel,
  subscriptionTone,
} from "./format";
import type { AdminUserDetailPayload } from "./types";

type DialogAction = "activate" | "deactivate" | "reset_password" | null;

const DIALOG_COPY: Record<
  Exclude<DialogAction, null>,
  { title: string; confirmLabel: string; tone: "primary" | "danger" }
> = {
  activate: {
    title: "Aktifkan akun?",
    confirmLabel: "Aktifkan Akun",
    tone: "primary",
  },
  deactivate: {
    title: "Nonaktifkan akun?",
    confirmLabel: "Nonaktifkan",
    tone: "danger",
  },
  reset_password: {
    title: "Kirim reset password?",
    confirmLabel: "Kirim Email Reset",
    tone: "primary",
  },
};

function RoleBadge({ role }: { role: string }) {
  const tone =
    role === "admin_website"
      ? "bg-teal-50 text-teal-700"
      : role === "admin"
        ? "bg-primary-pale text-primary"
        : role === "guru"
          ? "bg-blue-50 text-blue-700"
          : "bg-amber-50 text-amber-700";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${tone}`}>
      {roleLabel(role)}
    </span>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
        active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
      }`}
    >
      {active ? "Aktif" : "Nonaktif"}
    </span>
  );
}

export default function UserDetailClient({
  initialDetail,
  isSelf,
}: {
  initialDetail: AdminUserDetailPayload;
  isSelf: boolean;
}) {
  const [detail, setDetail] = useState(initialDetail);
  const [dialog, setDialog] = useState<DialogAction>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [notice, setNotice] = useState("");

  const user = detail.user;

  async function refreshDetail() {
    const response = await fetch(`/api/admin/users/${user.id}`, { cache: "no-store" });
    const data = await response.json().catch(() => null);
    if (response.ok && data?.user) {
      setDetail(data as AdminUserDetailPayload);
    }
  }

  function openDialog(action: Exclude<DialogAction, null>) {
    setDialogError("");
    setNotice("");
    setDialog(action);
  }

  async function confirmDialog() {
    if (!dialog || busy) return;
    const action =
      dialog === "activate"
        ? "activate"
        : dialog === "deactivate"
          ? "deactivate"
          : "send_password_reset";

    setBusy(true);
    setDialogError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDialogError(data.error || "Aksi gagal diproses.");
        return;
      }
      setDialog(null);
      if (dialog === "activate") setNotice("Akun pengguna berhasil diaktifkan kembali.");
      else if (dialog === "deactivate") {
        setNotice(
          data.session_revoked === false
            ? "Akun dinonaktifkan. Sesi login lama mungkin masih berlaku sampai kedaluwarsa."
            : "Akun pengguna berhasil dinonaktifkan dan akses loginnya dicabut.",
        );
      } else {
        setNotice("Email reset password sudah diminta. Minta pengguna memeriksa kotak masuknya.");
      }
      await refreshDetail();
    } catch {
      setDialogError("Gagal menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  const dialogDescription =
    dialog === "activate"
      ? "Akun akan bisa kembali login dan mengakses dashboard atau portal sesuai perannya."
      : dialog === "deactivate"
        ? "Akun dan seluruh datanya tetap tersimpan, tetapi pengguna tidak bisa login sampai akun diaktifkan kembali."
        : dialog === "reset_password"
          ? `Tautan reset password akan dikirim ke ${user.email ?? "email pengguna"}. Admin tidak dapat melihat atau menetapkan password baru.`
          : "";

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <Link
        href="/admin/pengguna"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} /> Kembali ke daftar pengguna
      </Link>

      {notice && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 size={16} className="shrink-0" /> {notice}
        </div>
      )}

      <section className="mt-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={user.nama} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">{user.nama}</h1>
              <RoleBadge role={user.role} />
              <ActiveBadge active={user.is_active} />
              {isSelf && (
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-500">
                  Akun Anda
                </span>
              )}
            </div>
            <p className="mt-1 break-all text-sm text-gray-500">{user.email ?? "Tanpa email"}</p>
            <p className="mt-1 text-xs text-gray-400">
              Terdaftar {formatDate(user.created_at)} · Diperbarui {formatDate(user.updated_at)}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-gray-900">Data akun</h2>
            <p className="mb-4 mt-1 text-sm text-gray-500">
              Perbarui nama dan nomor telepon pengguna.
            </p>
            <UserEditForm
              key={`${user.id}-${user.updated_at}`}
              user={{
                id: user.id,
                nama: user.nama,
                email: user.email,
                phone: user.phone,
              }}
              onSaved={refreshDetail}
            />
          </section>

          {(user.role === "orang_tua" || detail.parent_links.length > 0) && (
            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-gray-900">Anak tertaut</h2>
              <p className="mb-4 mt-1 text-sm text-gray-500">
                Tautan akun orang tua dengan siswa di sekolah.
              </p>
              {!detail.parent_links.length ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
                  Belum ada anak yang tertaut ke akun ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.parent_links.map((link) => {
                    const student = firstEmbed(link.students);
                    const kelas = firstEmbed(student?.classes);
                    return (
                      <article
                        key={`${link.student_id}-${link.relationship}`}
                        className="flex flex-col gap-1 rounded-xl border border-gray-100 bg-gray-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <h3 className="text-sm font-bold text-gray-900">
                            {student?.nama ?? "Siswa tidak ditemukan"}
                          </h3>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {kelas?.nama ?? "Kelas belum ditetapkan"} · {link.relationship}
                          </p>
                        </div>
                        <span className="text-xs text-gray-400">
                          Sejak {formatDate(link.consented_at ?? link.created_at)}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Riwayat tindakan admin</h2>
                <p className="mt-1 text-sm text-gray-500">20 tindakan terakhir untuk pengguna ini.</p>
              </div>
              <Link
                href={`/admin/audit?target_user_id=${user.id}`}
                className="shrink-0 text-xs font-bold text-primary hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            {!detail.audit.length ? (
              <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
                Belum ada tindakan admin untuk pengguna ini.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-gray-100">
                {detail.audit.map((entry) => (
                  <li key={entry.id} className="py-3">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {auditActionLabel(entry.action)}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          Oleh {entry.actor_nama ?? "Admin"} {entry.actor_email ? `(${entry.actor_email})` : ""}
                        </p>
                      </div>
                      <time className="whitespace-nowrap text-xs text-gray-400">
                        {formatDateTime(entry.created_at)}
                      </time>
                    </div>
                    <p className="mt-1.5 break-words text-xs text-gray-500">
                      {formatAuditDetails(entry.details)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Building2 size={18} className="text-primary" />
              <h2 className="text-lg font-bold text-gray-900">Sekolah</h2>
            </div>
            {user.school ? (
              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <p className="font-bold text-gray-900">{user.school.name}</p>
                  {user.school.address && (
                    <p className="mt-1 text-gray-500">{user.school.address}</p>
                  )}
                </div>
                {(user.school.phone || user.school.email) && (
                  <div className="space-y-1 text-xs text-gray-500">
                    {user.school.phone && <p>Telp. {user.school.phone}</p>}
                    {user.school.email && <p className="break-all">{user.school.email}</p>}
                  </div>
                )}
                <div className="border-t border-gray-100 pt-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${subscriptionTone(
                      user.school.subscription?.status ?? null,
                    )}`}
                  >
                    {subscriptionLabel(user.school.subscription)}
                  </span>
                  {user.school.subscription?.expires_at && (
                    <p className="mt-2 text-xs text-gray-500">
                      Berakhir {formatDate(user.school.subscription.expires_at)}
                    </p>
                  )}
                  {user.pending_request && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                      Ada pengajuan pembayaran yang menunggu verifikasi.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
                Pengguna belum terhubung ke sekolah mana pun.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900">Aksi akun</h2>
            <p className="mb-4 mt-1 text-sm text-gray-500">
              Semua tindakan admin tercatat di audit log.
            </p>
            <div className="space-y-2.5">
              {user.is_active ? (
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => openDialog("deactivate")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <UserX size={16} /> Nonaktifkan Akun
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openDialog("activate")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-light"
                >
                  <UserCheck size={16} /> Aktifkan Akun
                </button>
              )}
              <button
                type="button"
                disabled={!user.email}
                onClick={() => openDialog("reset_password")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <KeyRound size={16} /> Kirim Reset Password
              </button>
            </div>
            {isSelf && (
              <p className="mt-3 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-500">
                Anda tidak dapat menonaktifkan akun sendiri.
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-gray-400">
              Akun tidak dapat dihapus permanen. Nonaktifkan akun untuk mencabut akses tanpa
              menghilangkan data.
            </p>
          </section>
        </aside>
      </div>

      <UserActionDialog
        open={dialog !== null}
        title={dialog ? DIALOG_COPY[dialog].title : ""}
        description={dialogDescription}
        confirmLabel={dialog ? DIALOG_COPY[dialog].confirmLabel : ""}
        tone={dialog ? DIALOG_COPY[dialog].tone : "primary"}
        busy={busy}
        error={dialogError}
        onClose={() => {
          if (!busy) {
            setDialog(null);
            setDialogError("");
          }
        }}
        onConfirm={() => void confirmDialog()}
      />
    </div>
  );
}
