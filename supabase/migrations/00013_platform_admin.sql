-- ============================================================
-- Platform admin access, admin audit trail, and UI-managed
-- internal access (platform admins + billing operators).
-- ============================================================

-- 1. Internal platform admins (/admin). Separate from billing_operators
--    and from the school-level user_role enum.
create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from public, anon, authenticated;
grant select on public.platform_admins to authenticated;

create policy platform_admin_self_read on public.platform_admins
  for select to authenticated using (user_id = auth.uid());

-- 2. Audit trail for admin actions (access management, user management).
create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  action text not null,
  target_user_id uuid,
  target_school_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_admin_audit_log_created on public.admin_audit_log (created_at desc);
create index idx_admin_audit_log_target on public.admin_audit_log (target_user_id, created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from public, anon, authenticated;
grant select on public.admin_audit_log to authenticated;

-- 3. Helpers
create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

create policy platform_admin_audit_read on public.admin_audit_log
  for select to authenticated using (public.is_platform_admin());

-- Defense in depth: direct deletes cannot remove the last platform admin.
create function public.protect_last_platform_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.platform_admins')::bigint);
  if (select count(*) from public.platform_admins) <= 1 then
    raise exception using errcode = 'P5003', message = 'Tidak dapat mencabut admin platform terakhir.';
  end if;
  return old;
end;
$$;
revoke all on function public.protect_last_platform_admin() from public, anon, authenticated;

create trigger trg_protect_last_platform_admin
  before delete on public.platform_admins
  for each row execute function public.protect_last_platform_admin();

-- 4. Manage platform admins via UI (RPC)
create function public.add_platform_admin(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text;
  v_email text;
  v_school uuid;
begin
  if not public.is_platform_admin() then raise insufficient_privilege; end if;

  select nama, email, school_id into v_nama, v_email, v_school
    from public.profiles where id = p_user_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Akun pengguna tidak ditemukan.';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.platform_admins')::bigint);
  if exists (select 1 from public.platform_admins where user_id = p_user_id) then
    raise exception using errcode = '23505', message = 'Akun sudah menjadi admin platform.';
  end if;

  insert into public.platform_admins(user_id, created_by)
    values (p_user_id, auth.uid());
  insert into public.admin_audit_log(actor_id, action, target_user_id, target_school_id, details)
    values (auth.uid(), 'platform_admin.added', p_user_id, v_school,
      jsonb_build_object('nama', v_nama, 'email', v_email));
end;
$$;
revoke all on function public.add_platform_admin(uuid) from public, anon;
grant execute on function public.add_platform_admin(uuid) to authenticated;

create function public.remove_platform_admin(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text;
  v_email text;
  v_school uuid;
  v_count integer;
begin
  if not public.is_platform_admin() then raise insufficient_privilege; end if;
  if p_user_id = auth.uid() then
    raise exception using errcode = '42501', message = 'Tidak dapat mencabut akses admin platform milik sendiri.';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.platform_admins')::bigint);
  if not exists (select 1 from public.platform_admins where user_id = p_user_id) then
    raise exception using errcode = 'P0002', message = 'Akun bukan admin platform.';
  end if;

  select count(*) into v_count from public.platform_admins;
  if v_count <= 1 then
    raise exception using errcode = 'P5003', message = 'Tidak dapat mencabut admin platform terakhir.';
  end if;

  select nama, email, school_id into v_nama, v_email, v_school
    from public.profiles where id = p_user_id;
  delete from public.platform_admins where user_id = p_user_id;
  insert into public.admin_audit_log(actor_id, action, target_user_id, target_school_id, details)
    values (auth.uid(), 'platform_admin.removed', p_user_id, v_school,
      jsonb_build_object('nama', v_nama, 'email', v_email));
end;
$$;
revoke all on function public.remove_platform_admin(uuid) from public, anon;
grant execute on function public.remove_platform_admin(uuid) to authenticated;

-- 5. Manage billing operators via UI (RPC). Still a separate table/grant.
create function public.add_billing_operator(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text;
  v_email text;
  v_school uuid;
begin
  if not public.is_platform_admin() then raise insufficient_privilege; end if;

  select nama, email, school_id into v_nama, v_email, v_school
    from public.profiles where id = p_user_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Akun pengguna tidak ditemukan.';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.billing_operators')::bigint);
  if exists (select 1 from public.billing_operators where user_id = p_user_id) then
    raise exception using errcode = '23505', message = 'Akun sudah menjadi operator billing.';
  end if;

  insert into public.billing_operators(user_id) values (p_user_id);
  insert into public.admin_audit_log(actor_id, action, target_user_id, target_school_id, details)
    values (auth.uid(), 'billing_operator.added', p_user_id, v_school,
      jsonb_build_object('nama', v_nama, 'email', v_email));
end;
$$;
revoke all on function public.add_billing_operator(uuid) from public, anon;
grant execute on function public.add_billing_operator(uuid) to authenticated;

create function public.remove_billing_operator(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text;
  v_email text;
  v_school uuid;
begin
  if not public.is_platform_admin() then raise insufficient_privilege; end if;

  perform pg_advisory_xact_lock(hashtext('public.billing_operators')::bigint);
  if not exists (select 1 from public.billing_operators where user_id = p_user_id) then
    raise exception using errcode = 'P0002', message = 'Akun bukan operator billing.';
  end if;

  select nama, email, school_id into v_nama, v_email, v_school
    from public.profiles where id = p_user_id;
  delete from public.billing_operators where user_id = p_user_id;
  insert into public.admin_audit_log(actor_id, action, target_user_id, target_school_id, details)
    values (auth.uid(), 'billing_operator.removed', p_user_id, v_school,
      jsonb_build_object('nama', v_nama, 'email', v_email));
end;
$$;
revoke all on function public.remove_billing_operator(uuid) from public, anon;
grant execute on function public.remove_billing_operator(uuid) to authenticated;
