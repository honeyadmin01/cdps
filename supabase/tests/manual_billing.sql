begin;
insert into auth.users (id,email) values
 ('10000000-0000-4000-8000-000000000001','billing-a@example.invalid'),
 ('10000000-0000-4000-8000-000000000002','billing-b@example.invalid'),
 ('10000000-0000-4000-8000-000000000003','billing-ops@example.invalid');
insert into public.billing_operators values ('10000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select public.onboard_school('Billing A',null,null);
insert into students(nama,school_id) select 'Siswa ' || i,get_user_school_id() from generate_series(1,5) i;
do $$ begin
  begin
    insert into students(nama,school_id) values ('Over quota',get_user_school_id());
    raise exception 'Free limit not enforced';
  exception when sqlstate 'P5001' then null; end;
end $$;
select request_pro('20000000-0000-4000-8000-000000000001');
select request_pro('20000000-0000-4000-8000-000000000002');
do $$ begin
  assert (select count(*)=1 from pro_requests);
  begin
    perform review_pro('20000000-0000-4000-8000-000000000001',true,'test');
    raise exception 'School approved own request';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
select public.onboard_school('Billing B',null,null);
do $$ begin assert (select count(*)=0 from pro_requests); end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select review_pro('20000000-0000-4000-8000-000000000001',true,'transfer-01');
select review_pro('20000000-0000-4000-8000-000000000001',true,'transfer-01');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert (select tier='pro' and expires_at=now()+interval '1 month' from subscriptions);
  assert school_has_feature('laporan_triwulan');
end $$;
insert into students(nama,school_id) select 'Pro ' || i,get_user_school_id() from generate_series(6,50) i;
do $$ begin
  begin
    insert into students(nama,school_id) values ('51',get_user_school_id());
    raise exception 'Pro quota not enforced';
  exception when sqlstate 'P5001' then null; end;
end $$;
select request_pro('20000000-0000-4000-8000-000000000003');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
do $$ begin
  begin
    perform review_pro('20000000-0000-4000-8000-000000000003',true,'transfer-01');
    raise exception 'Reused payment reference';
  exception when unique_violation then null; end;
end $$;
select review_pro('20000000-0000-4000-8000-000000000003',true,'transfer-02');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$ begin assert (select tier='gratis' from subscriptions); end $$;
select request_pro('20000000-0000-4000-8000-000000000004');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select review_pro('20000000-0000-4000-8000-000000000004',false,null);
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert (select status='rejected' from pro_requests);
  assert (select tier='gratis' from subscriptions);
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
do $$ begin assert (select expires_at=(now()+interval '1 month')+interval '1 month' from subscriptions); end $$;
reset role;
update subscriptions set expires_at=now()-interval '1 minute' where school_id=get_user_school_id();
set local role authenticated;
do $$ begin
  assert (select count(*)=50 from students);
  assert not school_has_feature('laporan_triwulan');
  begin
    insert into students(nama,school_id) values ('Expired',get_user_school_id());
    raise exception 'Expired quota not enforced';
  exception when sqlstate 'P5001' then null; end;
end $$;
rollback;
