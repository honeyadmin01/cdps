-- One current entitlement per school. Existing ambiguous records require reconciliation.
alter table public.subscriptions add constraint subscriptions_school_unique unique (school_id);

create function public.check_student_quota() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  capacity integer;
begin
  -- Serialize admissions, including schools with no subscription row yet.
  perform 1 from public.schools where id = new.school_id for update;
  select max_students into capacity from public.subscriptions
    where school_id = new.school_id and status in ('active','trial')
      and tier <> 'gratis' and (expires_at is null or expires_at > now());
  capacity := coalesce(capacity, 5);
  if (select count(*) from public.students where school_id = new.school_id) >= capacity then
    raise exception using errcode = 'P5001', message = format('Kuota paket tercapai (%s siswa).', capacity);
  end if;
  return new;
end;
$$;
create trigger enforce_student_quota before insert on public.students
for each row execute function public.check_student_quota();

create table public.billing_operators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.billing_operators enable row level security;
revoke all on public.billing_operators from public, anon, authenticated;
grant select on public.billing_operators to authenticated;
create policy operator_self on public.billing_operators for select to authenticated using (user_id = auth.uid());

create table public.pro_requests (
  id uuid primary key,
  school_id uuid not null references public.schools(id),
  school_name text not null,
  requested_by uuid not null,
  created_at timestamptz not null default now(),
  amount_idr integer not null default 199000 check (amount_idr > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  payment_reference text unique,
  valid_until timestamptz
);
create unique index one_pending_pro_request on public.pro_requests(school_id) where status = 'pending';
alter table public.pro_requests enable row level security;
revoke all on public.pro_requests from public, anon, authenticated;
grant select on public.pro_requests to authenticated;
create policy read_requests on public.pro_requests for select to authenticated using (
  (public.is_school_admin() and school_id = public.get_user_school_id())
  or exists (select 1 from public.billing_operators where user_id = auth.uid())
);

create function public.request_pro(request_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  school uuid := public.get_user_school_id();
  existing uuid;
  school_label text;
begin
  if school is null or not public.is_school_admin() then raise insufficient_privilege; end if;
  select name into strict school_label from public.schools where id = school for update;
  select id into existing from public.pro_requests where school_id = school
    and (id = request_id or status = 'pending') order by created_at desc limit 1;
  if existing is not null then return existing; end if;
  if exists (select 1 from public.subscriptions where school_id = school
    and tier = 'enterprise' and status in ('trial','active') and (expires_at is null or expires_at > now())) then
    raise exception 'Paket Enterprise sudah aktif.';
  end if;
  insert into public.pro_requests(id,school_id,school_name,requested_by)
    values (request_id,school,school_label,auth.uid());
  return request_id;
end;
$$;

create function public.review_pro(request_id uuid, approve boolean, reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  item public.pro_requests;
  sub public.subscriptions;
  deadline timestamptz;
begin
  if not exists (select 1 from public.billing_operators where user_id = auth.uid()) then
    raise insufficient_privilege;
  end if;
  select * into strict item from public.pro_requests where id = request_id for update;
  if item.status <> 'pending' then return; end if;
  if approve is null then raise invalid_parameter_value; end if;
  if approve then
    if nullif(trim(reference),'') is null then raise exception 'Referensi pembayaran wajib diisi.'; end if;
    perform 1 from public.schools where id = item.school_id for update;
    insert into public.subscriptions(school_id) values (item.school_id) on conflict (school_id) do nothing;
    select * into strict sub from public.subscriptions where school_id = item.school_id for update;
    if sub.status in ('trial','active') and sub.tier <> 'gratis' and
       (sub.expires_at is null or (sub.tier = 'enterprise' and sub.expires_at > now())) then
      raise exception 'Periksa paket aktif sekolah sebelum menggantinya.';
    end if;
    deadline := (case when sub.tier = 'pro' and sub.status in ('trial','active')
      then greatest(now(),sub.expires_at) else now() end) + interval '1 month';
    update public.subscriptions set tier = 'pro', status = 'active', max_students = 50, max_teachers = 20,
      features = '["daily_report","portofolio","laporan","laporan_triwulan","multi_guru_kelas","live_cctv"]',
      started_at = case when sub.tier = 'pro' and sub.status = 'active' and sub.expires_at > now()
        then coalesce(sub.started_at,now()) else now() end, expires_at = deadline, updated_at = now()
      where school_id = item.school_id;
  end if;
  update public.pro_requests set status = case when approve then 'approved' else 'rejected' end,
    reviewed_by = auth.uid(), reviewed_at = now(), valid_until = deadline,
    payment_reference = case when approve then lower(trim(reference)) end where id = request_id;
end;
$$;
revoke all on function public.request_pro(uuid), public.review_pro(uuid,boolean,text) from public, anon;
grant execute on function public.request_pro(uuid), public.review_pro(uuid,boolean,text) to authenticated;

create function public.school_has_feature(feature text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.subscriptions where school_id = public.get_user_school_id()
    and tier <> 'gratis' and status in ('active','trial') and (expires_at is null or expires_at > now())
    and features ? feature);
$$;
create policy quarterly_reports_subscription on public.quarterly_reports as restrictive for all to authenticated
using (public.school_has_feature('laporan_triwulan')) with check (public.school_has_feature('laporan_triwulan'));
create policy attendance_subscription on public.attendance as restrictive for all to authenticated
using (public.school_has_feature('absensi_geofence')) with check (public.school_has_feature('absensi_geofence'));
create policy school_branding_subscription on public.school_branding as restrictive for all to authenticated
using (public.school_has_feature('sso_branding')) with check (public.school_has_feature('sso_branding'));
create policy notifications_subscription on public.notifications as restrictive for all to authenticated
using (public.school_has_feature('notifikasi_wa')) with check (public.school_has_feature('notifikasi_wa'));
create policy cctv_cameras_subscription on public.cctv_cameras as restrictive for all to authenticated
using (public.school_has_feature('live_cctv')) with check (public.school_has_feature('live_cctv'));
