"use client";

import { type ReactNode, useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function ParentLogout({ className, children }: { className?: string; children?: ReactNode }) {
  const [busy, setBusy] = useState(false);
  return <button type="button" disabled={busy} onClick={async () => { setBusy(true); await createClient().auth.signOut(); location.assign("/login"); }} className={className ?? "text-sm text-gray-500 underline"}>{busy ? "Keluar…" : children ?? "Keluar"}</button>;
}
