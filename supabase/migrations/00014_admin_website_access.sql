-- ============================================================
-- Dedicated website-admin role, own-profile visibility, and
-- service_role grants needed by /admin server operations.
-- ============================================================

-- 1. Distinct profile role for dedicated platform-admin accounts.
--    Access to /admin itself remains controlled by public.platform_admins.
alter type public.user_role add value if not exists 'admin_website';

-- 2. Users without a school (including platform admins) must be able to
--    read their own profile so admin gates can verify is_active.
drop policy if exists profile_select_self on public.profiles;
create policy profile_select_self on public.profiles
  for select to authenticated using (id = auth.uid());

-- 3. Service-role client used by /admin API routes and server pages needs
--    explicit table privileges (RLS is bypassed by service_role).
grant usage on schema public to service_role;

grant select on table
  public.profiles,
  public.schools,
  public.subscriptions,
  public.pro_requests,
  public.parent_student_links,
  public.students,
  public.classes,
  public.platform_admins,
  public.admin_audit_log,
  public.billing_operators
to service_role;

grant update on table public.profiles to service_role;
grant insert on table public.admin_audit_log to service_role;
grant usage, select on sequence public.admin_audit_log_id_seq to service_role;
