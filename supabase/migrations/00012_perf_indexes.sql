-- ============================================================
-- Performance indexes for the hottest list queries
-- + removal of redundant indexes.
-- ============================================================

-- Hot list queries: filter by school_id, order by date/name.
create index if not exists idx_portfolios_school_tanggal
  on public.portfolios (school_id, tanggal desc);
create index if not exists idx_daily_reports_school_tanggal
  on public.daily_reports (school_id, tanggal desc);
create index if not exists idx_notifications_school_created
  on public.notifications (school_id, created_at desc);
create index if not exists idx_quarterly_reports_school_period
  on public.quarterly_reports (school_id, tahun desc, triwulan desc);
create index if not exists idx_classes_school_nama
  on public.classes (school_id, nama);
create index if not exists idx_attendance_tanggal_profile
  on public.attendance (tanggal, profile_id);
create index if not exists idx_parent_messages_student_created
  on public.parent_messages (student_id, created_at);
create index if not exists idx_billing_audit_occurred
  on public.billing_audit (occurred_at desc);

-- Redundant single-column indexes: their column is already the leading
-- column of an existing unique-constraint index, so the planner never
-- needs them. Dropping them removes pure write overhead.
--   profiles(school_id)      -> unique (school_id, id)        [00004]
--   students(school_id)      -> unique (school_id, id)        [00004]
--   subscriptions(school_id) -> unique (school_id)            [00005]
--   attendance(profile_id)   -> unique (profile_id, tanggal)  [00001]
drop index if exists public.idx_profiles_school;
drop index if exists public.idx_students_school;
drop index if exists public.idx_subscriptions_school;
drop index if exists public.idx_attendance_profile;
