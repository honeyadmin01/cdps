export type AdminSchoolOption = {
  id: string;
  name: string;
};

export type AdminUserSchool = {
  id: string;
  name: string;
  subscription: {
    tier: string;
    status: string;
    expires_at: string | null;
  } | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
};

export type AdminUser = {
  id: string;
  nama: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  school_id: string | null;
  created_at: string;
  updated_at: string;
  school: AdminUserSchool | null;
  pending_request: boolean;
};

export type ParentStudentLink = {
  student_id: string;
  relationship: string;
  consented_at: string | null;
  created_at: string;
  students:
    | {
        nama: string;
        classes?: { nama: string } | { nama: string }[] | null;
      }
    | {
        nama: string;
        classes?: { nama: string } | { nama: string }[] | null;
      }[]
    | null;
};

export type AdminAuditEntry = {
  id: number;
  actor_id: string;
  action: string;
  target_user_id: string | null;
  target_school_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  actor_nama: string | null;
  actor_email: string | null;
  target_nama: string | null;
  target_email: string | null;
};

export type AdminUserDetailPayload = {
  user: AdminUser;
  parent_links: ParentStudentLink[];
  audit: AdminAuditEntry[];
};

export type InternalAccessRow = {
  user_id: string;
  created_at: string | null;
  created_by: string | null;
  nama: string | null;
  email: string | null;
  role: string | null;
  is_active: boolean | null;
  is_self: boolean;
};
