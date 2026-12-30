import Link from "next/link";
import { ChevronRight, School } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import {
  formatDate,
  roleLabel,
  subscriptionLabel,
  subscriptionTone,
} from "./format";
import type { AdminUser } from "./types";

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

function StatusBadge({ active }: { active: boolean }) {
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

function SubscriptionCell({ user }: { user: AdminUser }) {
  return (
    <div className="space-y-1">
      <span
        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${subscriptionTone(
          user.school?.subscription?.status ?? null,
        )}`}
      >
        {subscriptionLabel(user.school?.subscription)}
      </span>
      {user.pending_request && (
        <div className="text-[11px] font-semibold text-amber-700">Menunggu verifikasi</div>
      )}
    </div>
  );
}

export default function UserTable({ users }: { users: AdminUser[] }) {
  if (!users.length) {
    return (
      <div className="px-5 py-12 text-center">
        <p className="text-sm font-semibold text-gray-700">Tidak ada pengguna ditemukan</p>
        <p className="mt-1 text-sm text-gray-400">
          Coba ubah kata pencarian atau filter yang dipilih.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-5 py-3 font-semibold">Pengguna</th>
              <th className="px-5 py-3 font-semibold">Sekolah</th>
              <th className="px-5 py-3 font-semibold">Peran</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Langganan</th>
              <th className="px-5 py-3 font-semibold">Terdaftar</th>
              <th className="px-5 py-3 font-semibold" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50/60">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.nama} />
                    <div className="min-w-0">
                      <div className="max-w-[220px] truncate font-semibold text-gray-900">
                        {user.nama}
                      </div>
                      <div className="max-w-[240px] truncate text-xs text-gray-500">
                        {user.email ?? "—"}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  {user.school ? (
                    <span className="line-clamp-2 max-w-[180px] text-gray-600">{user.school.name}</span>
                  ) : (
                    <span className="text-gray-400">Belum ada sekolah</span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <RoleBadge role={user.role} />
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge active={user.is_active} />
                </td>
                <td className="px-5 py-3.5">
                  <SubscriptionCell user={user} />
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-gray-500">
                  {formatDate(user.created_at)}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <Link
                    href={`/admin/pengguna/${user.id}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-pale"
                    aria-label={`Kelola ${user.nama}`}
                  >
                    Kelola <ChevronRight size={14} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 p-4 md:hidden">
        {users.map((user) => (
          <article key={user.id} className="rounded-xl border border-gray-100 bg-white p-4">
            <div className="flex items-start gap-3">
              <Avatar name={user.nama} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-bold text-gray-900">{user.nama}</h3>
                  <StatusBadge active={user.is_active} />
                </div>
                <p className="mt-0.5 truncate text-xs text-gray-500">{user.email ?? "—"}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <RoleBadge role={user.role} />
                  <SubscriptionCell user={user} />
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
                  <School size={13} className="shrink-0" />
                  <span className="truncate">{user.school?.name ?? "Belum ada sekolah"}</span>
                </div>
                <p className="mt-1 text-xs text-gray-400">Terdaftar {formatDate(user.created_at)}</p>
              </div>
            </div>
            <Link
              href={`/admin/pengguna/${user.id}`}
              className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-primary/20 bg-primary-pale px-3 py-2 text-sm font-bold text-primary"
            >
              Kelola pengguna <ChevronRight size={15} />
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}
