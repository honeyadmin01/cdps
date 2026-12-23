create table public.billing_audit (
  id bigint generated always as identity primary key,
  request_id uuid not null,
  school_id uuid not null,
  school_name text not null,
  action text not null check (action in ('approved','rejected')),
  amount_idr integer not null,
  payment_reference text,
  valid_until timestamptz,
  actor uuid not null,
  occurred_at timestamptz not null default now()
);
alter table public.billing_audit enable row level security;
revoke all on public.billing_audit from public, anon, authenticated;
grant select on public.billing_audit to authenticated;
create policy billing_operator_audit on public.billing_audit for select to authenticated
using (exists (select 1 from public.billing_operators where user_id = auth.uid()));

create or replace function public.review_pro(request_id uuid, approve boolean, reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  item public.pro_requests;
  sub public.subscriptions;
  deadline timestamptz;
  payment_ref text;
begin
  if not exists (select 1 from public.billing_operators where user_id = auth.uid()) then
    raise insufficient_privilege;
  end if;
  select * into strict item from public.pro_requests where id = request_id for update;
  if item.status <> 'pending' then return; end if;
  if approve is null then raise invalid_parameter_value; end if;
  if approve then
    payment_ref := lower(nullif(trim(reference),''));
    if payment_ref is null then raise exception 'Referensi pembayaran wajib diisi.'; end if;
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
        then coalesce(sub.started_at,now()) else now() end,
      expires_at = deadline, updated_at = now() where school_id = item.school_id;
  end if;
  update public.pro_requests set status = case when approve then 'approved' else 'rejected' end,
    reviewed_by = auth.uid(), reviewed_at = now(), valid_until = deadline,
    payment_reference = payment_ref where id = request_id;
  insert into public.billing_audit(request_id,school_id,school_name,action,amount_idr,payment_reference,valid_until,actor)
    values (item.id,item.school_id,item.school_name,case when approve then 'approved' else 'rejected' end,
      item.amount_idr,payment_ref,deadline,auth.uid());
end;
$$;
revoke all on function public.review_pro(uuid,boolean,text) from public, anon;
grant execute on function public.review_pro(uuid,boolean,text) to authenticated;

create function public.operator_school_overview()
returns table(school_id uuid, school_name text, created_at timestamptz, admin_name text,
  admin_email text, student_count bigint, teacher_count bigint, tier public.subscription_tier,
  status public.subscription_status, expires_at timestamptz, pending_request uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.billing_operators where user_id = auth.uid()) then
    raise insufficient_privilege;
  end if;
  return query
    select s.id,s.name,s.created_at,p.nama,p.email,
      (select count(*) from public.students st where st.school_id=s.id),
      (select count(*) from public.profiles pr where pr.school_id=s.id and pr.role='guru' and pr.is_active),
      coalesce(sub.tier,'gratis'::public.subscription_tier),
      coalesce(sub.status,'trial'::public.subscription_status),sub.expires_at,
      (select r.id from public.pro_requests r where r.school_id=s.id and r.status='pending' limit 1)
    from public.schools s
    left join lateral (select pr.nama,pr.email from public.profiles pr
      where pr.school_id=s.id and pr.role='admin' and pr.is_active order by pr.created_at limit 1) p on true
    left join public.subscriptions sub on sub.school_id=s.id
    order by s.created_at desc;
end;
$$;
revoke all on function public.operator_school_overview() from public, anon;
grant execute on function public.operator_school_overview() to authenticated;
