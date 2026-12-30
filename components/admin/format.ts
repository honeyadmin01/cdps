export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin sekolah",
  guru: "Guru",
  orang_tua: "Orang tua",
  admin_website: "Admin website",
};

export const SUBSCRIPTION_TIER_LABELS: Record<string, string> = {
  gratis: "Gratis",
  pro: "Pro",
  enterprise: "Enterprise",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  trial: "Trial",
  active: "Aktif",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "user.activated": "Akun diaktifkan",
  "user.deactivated": "Akun dinonaktifkan",
  "user.profile_updated": "Profil diperbarui",
  "user.password_reset_sent": "Reset password dikirim",
  "platform_admin.added": "Admin platform ditambahkan",
  "platform_admin.removed": "Admin platform dicabut",
  "billing_operator.added": "Operator billing ditambahkan",
  "billing_operator.removed": "Operator billing dicabut",
};

export const AUDIT_ACTION_OPTIONS = [
  { value: "user.activated", label: AUDIT_ACTION_LABELS["user.activated"] },
  { value: "user.deactivated", label: AUDIT_ACTION_LABELS["user.deactivated"] },
  { value: "user.profile_updated", label: AUDIT_ACTION_LABELS["user.profile_updated"] },
  { value: "user.password_reset_sent", label: AUDIT_ACTION_LABELS["user.password_reset_sent"] },
  { value: "platform_admin.added", label: AUDIT_ACTION_LABELS["platform_admin.added"] },
  { value: "platform_admin.removed", label: AUDIT_ACTION_LABELS["platform_admin.removed"] },
  { value: "billing_operator.added", label: AUDIT_ACTION_LABELS["billing_operator.added"] },
  { value: "billing_operator.removed", label: AUDIT_ACTION_LABELS["billing_operator.removed"] },
] as const;

const DATE_FORMAT = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const DATETIME_FORMAT = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return DATE_FORMAT.format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${DATETIME_FORMAT.format(date)} WIB`;
}

export function roleLabel(role: string | null | undefined): string {
  if (!role) return "—";
  return ROLE_LABELS[role] ?? role;
}

export function subscriptionLabel(
  subscription: { tier: string; status: string } | null | undefined,
): string {
  if (!subscription) return "Belum ada langganan";
  const tier = SUBSCRIPTION_TIER_LABELS[subscription.tier] ?? subscription.tier;
  const status = SUBSCRIPTION_STATUS_LABELS[subscription.status] ?? subscription.status;
  return `${tier} · ${status}`;
}

export function subscriptionTone(status: string | null | undefined): string {
  switch (status) {
    case "active":
      return "bg-green-50 text-green-700";
    case "trial":
      return "bg-blue-50 text-blue-700";
    case "expired":
      return "bg-red-50 text-red-700";
    case "cancelled":
      return "bg-gray-100 text-gray-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function formatAuditDetails(details: Record<string, unknown> | null | undefined): string {
  if (!details || typeof details !== "object") return "—";
  const labels: Record<string, string> = {
    nama: "Nama",
    email: "Email",
    phone: "Telepon",
    previous_nama: "Nama sebelumnya",
    previous_phone: "Telepon sebelumnya",
    changed_fields: "Field diubah",
    session_revoked: "Sesi dicabut",
  };

  const parts: string[] = [];
  for (const [key, value] of Object.entries(details)) {
    if (value === null || value === undefined || value === "") continue;
    let rendered: string;
    if (typeof value === "boolean") rendered = value ? "Ya" : "Tidak";
    else if (Array.isArray(value)) rendered = value.map(String).join(", ");
    else if (typeof value === "object") rendered = JSON.stringify(value);
    else rendered = String(value);
    parts.push(`${labels[key] ?? key}: ${rendered}`);
  }
  return parts.length ? parts.join(" · ") : "—";
}

export function firstEmbed<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
