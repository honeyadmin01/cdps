alter table public.profiles alter column school_id drop not null;
alter table public.profiles alter column school_id drop default;

-- Keep school membership and privileged fields under server control.
create or replace function public.auto_create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nama, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'nama', new.email, ''), new.email, 'admin');
  return new;
end;
$$;

create or replace function public.auto_create_subscription() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.subscriptions (school_id) values (new.id);
  return new;
end;
$$;

create or replace function public.get_user_school_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select school_id from public.profiles
  where id = auth.uid() and is_active and role in ('admin', 'guru');
$$;

create function public.onboard_school(school_name text, school_address text, school_phone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  member public.profiles;
  result uuid;
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  if nullif(btrim(school_name), '') is null then raise invalid_parameter_value; end if;

  -- Repair missing legacy profiles and serialize retries for the same account.
  insert into public.profiles (id, nama, email, role)
  select id, coalesce(raw_user_meta_data->>'nama', email, ''), email, 'admin'
  from auth.users where id = auth.uid() on conflict (id) do nothing;
  select * into strict member from public.profiles where id = auth.uid() for update;
  if not member.is_active or member.role <> 'admin' then raise insufficient_privilege; end if;
  if member.school_id is not null then return member.school_id; end if;

  insert into public.schools (name, address, phone)
  values (btrim(school_name), school_address, school_phone) returning id into result;
  update public.profiles set school_id = result where id = member.id;
  return result;
end;
$$;
revoke all on function public.onboard_school(text,text,text) from public, anon;
grant execute on function public.onboard_school(text,text,text) to authenticated;

drop policy school_insert on public.schools;
drop policy profile_update on public.profiles;
create policy profile_self_read on public.profiles for select to authenticated using (id = auth.uid());
create policy subscription_read on public.subscriptions for select to authenticated
using (school_id = public.get_user_school_id());

create function public.is_school_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid()
    and school_id is not null and is_active and role = 'admin');
$$;
create policy school_update on public.schools for update to authenticated
using (id = public.get_user_school_id() and public.is_school_admin());
create policy student_delete on public.students for delete to authenticated
using (school_id = public.get_user_school_id() and public.is_school_admin());

drop policy attendance_select on public.attendance;
create policy attendance_select on public.attendance for select to authenticated using (
  public.get_user_school_id() is not null and
  (profile_id = auth.uid() or (public.is_school_admin() and exists
    (select 1 from public.profiles p where p.id = profile_id and p.school_id = public.get_user_school_id())))
);
create policy attendance_insert on public.attendance for insert to authenticated
with check (profile_id = auth.uid() and public.get_user_school_id() is not null);
create policy attendance_update on public.attendance for update to authenticated
using (profile_id = auth.uid() and public.get_user_school_id() is not null);

-- Require related records to belong to the same school even on direct database API writes.
alter table public.profiles add unique (school_id, id);
alter table public.classes add unique (school_id, id);
alter table public.students add unique (school_id, id);
alter table public.classes drop constraint classes_wali_id_fkey,
  add constraint classes_wali_id_fkey foreign key (school_id, wali_id)
  references public.profiles(school_id, id) on delete set null (wali_id);
alter table public.students drop constraint students_class_id_fkey,
  add constraint students_class_id_fkey foreign key (school_id, class_id)
  references public.classes(school_id, id) on delete set null (class_id);
alter table public.daily_reports drop constraint daily_reports_student_id_fkey,
  add constraint daily_reports_student_id_fkey foreign key (school_id, student_id)
  references public.students(school_id, id) on delete cascade;
alter table public.daily_reports drop constraint daily_reports_created_by_fkey,
  add constraint daily_reports_created_by_fkey foreign key (school_id, created_by)
  references public.profiles(school_id, id) on delete no action;
alter table public.portfolios drop constraint portfolios_student_id_fkey,
  add constraint portfolios_student_id_fkey foreign key (school_id, student_id)
  references public.students(school_id, id) on delete cascade;
alter table public.portfolios drop constraint portfolios_created_by_fkey,
  add constraint portfolios_created_by_fkey foreign key (school_id, created_by)
  references public.profiles(school_id, id) on delete no action;
alter table public.quarterly_reports drop constraint quarterly_reports_student_id_fkey,
  add constraint quarterly_reports_student_id_fkey foreign key (school_id, student_id)
  references public.students(school_id, id) on delete cascade;
alter table public.quarterly_reports drop constraint quarterly_reports_created_by_fkey,
  add constraint quarterly_reports_created_by_fkey foreign key (school_id, created_by)
  references public.profiles(school_id, id) on delete no action;
alter table public.notifications drop constraint notifications_student_id_fkey,
  add constraint notifications_student_id_fkey foreign key (school_id, student_id)
  references public.students(school_id, id) on delete set null (student_id);
alter table public.notifications drop constraint notifications_created_by_fkey,
  add constraint notifications_created_by_fkey foreign key (school_id, created_by)
  references public.profiles(school_id, id) on delete no action;

-- Grant only operations used by the application. Ownership checks run through RLS.
revoke all on schools, subscriptions, profiles, classes, students, daily_reports, portfolios, growth_records, attendance, quarterly_reports, notifications, cctv_cameras, school_branding from public, anon, authenticated;
grant select on schools, subscriptions, profiles, classes, students, daily_reports, portfolios, growth_records, attendance, quarterly_reports, notifications, cctv_cameras, school_branding to authenticated;
grant update (name, address, phone, email) on schools to authenticated;
grant insert, update on classes, students, daily_reports, quarterly_reports, school_branding, cctv_cameras to authenticated;
grant delete on students, cctv_cameras to authenticated;
grant insert on notifications, portfolios, growth_records, attendance to authenticated;
grant update (check_out) on attendance to authenticated;
create policy students_admin_insert on students as restrictive for insert to authenticated
with check (public.is_school_admin());
create policy students_admin_update on students as restrictive for update to authenticated
using (public.is_school_admin());
create policy classes_admin_insert on classes as restrictive for insert to authenticated
with check (public.is_school_admin());
create policy classes_admin_update on classes as restrictive for update to authenticated
using (public.is_school_admin());
create policy school_branding_admin_insert on school_branding as restrictive for insert to authenticated
with check (public.is_school_admin());
create policy school_branding_admin_update on school_branding as restrictive for update to authenticated
using (public.is_school_admin());
create policy cctv_cameras_admin_insert on cctv_cameras as restrictive for insert to authenticated
with check (public.is_school_admin());
create policy cctv_cameras_admin_update on cctv_cameras as restrictive for update to authenticated
using (public.is_school_admin());
create policy cctv_cameras_admin_delete on cctv_cameras as restrictive for delete to authenticated
using (public.is_school_admin());
