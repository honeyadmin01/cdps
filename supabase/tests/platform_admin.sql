begin;
insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-000000000001', 'platform-admin-a@example.invalid'),
  ('30000000-0000-4000-8000-000000000002', 'platform-admin-b@example.invalid'),
  ('30000000-0000-4000-8000-000000000003', 'platform-user-c@example.invalid');

-- Bootstrap the first test platform admin (as migration owner).
insert into public.platform_admins (user_id) values ('30000000-0000-4000-8000-000000000001');

set local role authenticated;

-- Non-admin cannot grant or revoke admin access.
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000003', true);
do $$ begin
  begin
    perform public.add_platform_admin('30000000-0000-4000-8000-000000000002');
    raise exception 'Non-admin added platform admin';
  exception when insufficient_privilege then null; end;
  begin
    perform public.remove_platform_admin('30000000-0000-4000-8000-000000000001');
    raise exception 'Non-admin removed platform admin';
  exception when insufficient_privilege then null; end;
end $$;

-- Existing admin can add another admin.
set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
select public.add_platform_admin('30000000-0000-4000-8000-000000000002');

reset role;
do $$ declare v_count integer; begin
  select count(*) into v_count from public.platform_admins
    where user_id in ('30000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002');
  if v_count <> 2 then raise exception 'Expected 2 test platform admins, got %', v_count; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
do $$ declare v_count integer; begin
  select count(*) into v_count from public.admin_audit_log
    where action = 'platform_admin.added' and target_user_id = '30000000-0000-4000-8000-000000000002';
  if v_count <> 1 then raise exception 'Expected 1 added-admin audit row, got %', v_count; end if;
  begin
    perform public.add_platform_admin('30000000-0000-4000-8000-000000000002');
    raise exception 'Duplicate platform admin accepted';
  exception when unique_violation then null; end;
end $$;

-- Admin cannot revoke own platform admin access.
do $$ begin
  begin
    perform public.remove_platform_admin('30000000-0000-4000-8000-000000000001');
    raise exception 'Admin removed own access';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
do $$ declare v_count integer; begin
  select count(*) into v_count from public.platform_admins
    where user_id in ('30000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002');
  if v_count <> 2 then raise exception 'Self-removal changed admin count: %', v_count; end if;
end $$;

-- Admin can revoke another admin (test admin remains).
set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
select public.remove_platform_admin('30000000-0000-4000-8000-000000000002');

reset role;
do $$ declare v_count integer; begin
  select count(*) into v_count from public.platform_admins
    where user_id in ('30000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002');
  if v_count <> 1 then raise exception 'Expected 1 remaining test platform admin, got %', v_count; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
do $$ declare v_count integer; begin
  select count(*) into v_count from public.admin_audit_log
    where action = 'platform_admin.removed' and target_user_id = '30000000-0000-4000-8000-000000000002';
  if v_count <> 1 then raise exception 'Expected 1 removed-admin audit row, got %', v_count; end if;
  begin
    delete from public.platform_admins where user_id = '30000000-0000-4000-8000-000000000001';
    raise exception 'Authenticated user deleted platform admin directly';
  exception when insufficient_privilege then null; end;
end $$;

-- Last-admin trigger blocks even owner deletes. Remove any real admins
-- other than the test admin first (rolled back at the end).
reset role;
delete from public.platform_admins where user_id <> '30000000-0000-4000-8000-000000000001';
do $$ begin
  begin
    delete from public.platform_admins where user_id = '30000000-0000-4000-8000-000000000001';
    raise exception 'Last platform admin was removed';
  exception when sqlstate 'P5003' then null; end;
end $$;
do $$ declare v_count integer; begin
  select count(*) into v_count from public.platform_admins
    where user_id = '30000000-0000-4000-8000-000000000001';
  if v_count <> 1 then raise exception 'Expected test admin to remain, got %', v_count; end if;
end $$;

-- Billing operators are managed separately, and only by platform admins.
set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
select public.add_billing_operator('30000000-0000-4000-8000-000000000003');

reset role;
do $$ declare v_count integer; begin
  select count(*) into v_count from public.billing_operators
    where user_id = '30000000-0000-4000-8000-000000000003';
  if v_count <> 1 then raise exception 'Expected billing operator to be added, got %', v_count; end if;
  select count(*) into v_count from public.admin_audit_log
    where action = 'billing_operator.added' and target_user_id = '30000000-0000-4000-8000-000000000003';
  if v_count <> 1 then raise exception 'Expected 1 added-operator audit row, got %', v_count; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
select public.remove_billing_operator('30000000-0000-4000-8000-000000000003');

reset role;
do $$ declare v_count integer; begin
  select count(*) into v_count from public.billing_operators
    where user_id = '30000000-0000-4000-8000-000000000003';
  if v_count <> 0 then raise exception 'Expected billing operator to be removed, got %', v_count; end if;
  select count(*) into v_count from public.admin_audit_log
    where action = 'billing_operator.removed' and target_user_id = '30000000-0000-4000-8000-000000000003';
  if v_count <> 1 then raise exception 'Expected 1 removed-operator audit row, got %', v_count; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000003', true);
do $$ begin
  begin
    perform public.add_billing_operator('30000000-0000-4000-8000-000000000003');
    raise exception 'Non-admin added billing operator';
  exception when insufficient_privilege then null; end;
end $$;

rollback;
