import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/utils/admin-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  AdminApiError,
  adminErrorResponse,
  enforceAdminRateLimit,
  isUuid,
  logAdminAudit,
  parseUserAction,
} from "@/utils/admin-users";
import { getAdminUserDetail } from "@/utils/admin-data";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const { id } = await params;
    if (!isUuid(id)) throw new AdminApiError(400, "ID pengguna tidak valid.");

    const admin = createAdminClient();
    const detail = await getAdminUserDetail(admin, id);
    if (!detail) throw new AdminApiError(404, "Pengguna tidak ditemukan.");

    return NextResponse.json(detail);
  } catch (error) {
    return adminErrorResponse(error);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return auth.response;

    const { id } = await params;
    if (!isUuid(id)) throw new AdminApiError(400, "ID pengguna tidak valid.");

    const limited = await enforceAdminRateLimit(auth.user.id, "user-mutation");
    if (limited) return limited;

    const action = parseUserAction(await req.json().catch(() => null));
    const admin = createAdminClient();

    const { data: target, error: targetError } = await admin
      .from("profiles")
      .select("id, nama, email, phone, role, is_active, school_id")
      .eq("id", id)
      .maybeSingle();

    if (targetError) throw targetError;
    if (!target) throw new AdminApiError(404, "Pengguna tidak ditemukan.");

    if (action.action === "update_profile") {
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (action.nama !== undefined) updates.nama = action.nama;
      if (action.phone !== undefined) updates.phone = action.phone;

      const { error: updateError } = await admin.from("profiles").update(updates).eq("id", id);
      if (updateError) throw updateError;

      await logAdminAudit(admin, {
        actor_id: auth.user.id,
        action: "user.profile_updated",
        target_user_id: id,
        target_school_id: target.school_id,
        details: {
          nama: action.nama ?? target.nama,
          email: target.email,
          changed_fields: Object.keys(updates).filter((key) => key !== "updated_at"),
          previous_nama: target.nama,
          previous_phone: target.phone,
          phone: action.phone !== undefined ? action.phone : target.phone,
        },
      });

      return NextResponse.json({ success: true, action: action.action });
    }

    if (action.action === "activate") {
      const { error: authError } = await admin.auth.admin.updateUserById(id, {
        ban_duration: "none",
      });
      if (authError) {
        console.error("[admin-users] Gagal mencabut blokir login:", authError);
        throw new AdminApiError(500, "Gagal memulihkan akses login pengguna.");
      }

      const { error: updateError } = await admin
        .from("profiles")
        .update({ is_active: true, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (updateError) throw updateError;

      await logAdminAudit(admin, {
        actor_id: auth.user.id,
        action: "user.activated",
        target_user_id: id,
        target_school_id: target.school_id,
        details: { nama: target.nama, email: target.email },
      });

      return NextResponse.json({ success: true, action: action.action });
    }

    if (action.action === "deactivate") {
      if (id === auth.user.id) {
        throw new AdminApiError(403, "Tidak dapat menonaktifkan akun sendiri.");
      }

      const { error: updateError } = await admin
        .from("profiles")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (updateError) throw updateError;

      let sessionRevoked = true;
      const { error: authError } = await admin.auth.admin.updateUserById(id, {
        ban_duration: "876000h",
      });
      if (authError) {
        sessionRevoked = false;
        console.error("[admin-users] Akun dinonaktifkan, tetapi blokir login gagal:", authError);
      }

      await logAdminAudit(admin, {
        actor_id: auth.user.id,
        action: "user.deactivated",
        target_user_id: id,
        target_school_id: target.school_id,
        details: { nama: target.nama, email: target.email, session_revoked: sessionRevoked },
      });

      return NextResponse.json({
        success: true,
        action: action.action,
        session_revoked: sessionRevoked,
      });
    }

    if (action.action === "send_password_reset") {
      if (!target.email) {
        throw new AdminApiError(400, "Akun tidak memiliki alamat email.");
      }

      const origin = new URL(req.url).origin;
      const { error: resetError } = await auth.supabase.auth.resetPasswordForEmail(target.email, {
        redirectTo: `${origin}/auth/callback?next=/password-update`,
      });
      if (resetError) {
        console.error("[admin-users] Gagal mengirim reset password:", resetError);
        throw new AdminApiError(502, "Gagal mengirim email reset password.");
      }

      await logAdminAudit(admin, {
        actor_id: auth.user.id,
        action: "user.password_reset_sent",
        target_user_id: id,
        target_school_id: target.school_id,
        details: { nama: target.nama, email: target.email },
      });

      return NextResponse.json({ success: true, action: action.action });
    }

    throw new AdminApiError(400, "Aksi admin tidak dikenali.");
  } catch (error) {
    return adminErrorResponse(error);
  }
}
