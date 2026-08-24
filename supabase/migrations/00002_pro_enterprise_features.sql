-- ============================================================
-- CDPS Schema Update: Pro & Enterprise Features
-- ============================================================

-- 10. QUARTERLY REPORTS (Laporan Triwulan Otomatis)
CREATE TABLE quarterly_reports (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id    uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  tahun         integer NOT NULL,
  triwulan      integer NOT NULL CHECK (triwulan BETWEEN 1 AND 4),
  judul         text,
  ringkasan     text,
  aspek_data    jsonb NOT NULL DEFAULT '{}',
  rekomendasi   text,
  status        text NOT NULL DEFAULT 'draft',
  generated_at  timestamptz NOT NULL DEFAULT now(),
  created_by    uuid REFERENCES profiles(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, tahun, triwulan)
);

CREATE INDEX idx_quarterly_reports_school ON quarterly_reports(school_id);
CREATE INDEX idx_quarterly_reports_student ON quarterly_reports(student_id);

ALTER TABLE quarterly_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY quarterly_report_select ON quarterly_reports
  FOR SELECT USING (school_id = get_user_school_id());
CREATE POLICY quarterly_report_insert ON quarterly_reports
  FOR INSERT WITH CHECK (school_id = get_user_school_id());
CREATE POLICY quarterly_report_update ON quarterly_reports
  FOR UPDATE USING (school_id = get_user_school_id());

-- 11. NOTIFICATIONS (Notifikasi WhatsApp)
CREATE TABLE notifications (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id    uuid REFERENCES students(id) ON DELETE SET NULL,
  tipe          text NOT NULL DEFAULT 'info',
  judul         text NOT NULL,
  pesan         text NOT NULL,
  target_wa     text,
  status        text NOT NULL DEFAULT 'pending',
  sent_at       timestamptz,
  channel       text NOT NULL DEFAULT 'whatsapp',
  created_by    uuid REFERENCES profiles(id),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_school ON notifications(school_id);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_select ON notifications
  FOR SELECT USING (school_id = get_user_school_id());
CREATE POLICY notification_insert ON notifications
  FOR INSERT WITH CHECK (school_id = get_user_school_id());

-- 12. CCTV CAMERAS (Live CCTV)
CREATE TABLE cctv_cameras (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  nama          text NOT NULL,
  stream_url    text NOT NULL,
  location      text,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_cctv_cameras_school ON cctv_cameras(school_id);

ALTER TABLE cctv_cameras ENABLE ROW LEVEL SECURITY;
CREATE POLICY cctv_select ON cctv_cameras
  FOR SELECT USING (school_id = get_user_school_id());
CREATE POLICY cctv_insert ON cctv_cameras
  FOR INSERT WITH CHECK (school_id = get_user_school_id());
CREATE POLICY cctv_update ON cctv_cameras
  FOR UPDATE USING (school_id = get_user_school_id());
CREATE POLICY cctv_delete ON cctv_cameras
  FOR DELETE USING (school_id = get_user_school_id());

-- 13. SCHOOL BRANDING (SSO & Branding Khusus)
CREATE TABLE school_branding (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE UNIQUE,
  primary_color text DEFAULT '#0D9488',
  logo_url      text,
  custom_domain text,
  sso_enabled   boolean NOT NULL DEFAULT false,
  sso_provider  text,
  footer_text   text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE school_branding ENABLE ROW LEVEL SECURITY;
CREATE POLICY branding_select ON school_branding
  FOR SELECT USING (school_id = get_user_school_id());
CREATE POLICY branding_insert ON school_branding
  FOR INSERT WITH CHECK (school_id = get_user_school_id());
CREATE POLICY branding_update ON school_branding
  FOR UPDATE USING (school_id = get_user_school_id());
