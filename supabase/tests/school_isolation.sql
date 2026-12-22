begin;
insert into auth.users (id, email) values
 ('00000000-0000-4000-8000-000000000001','admin-a@example.invalid'),
 ('00000000-0000-4000-8000-000000000002','admin-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select public.onboard_school('Test A',null,null);
select public.onboard_school('Retry A',null,null);
insert into students (nama,school_id) values ('Test student',get_user_school_id());
insert into daily_reports (school_id,student_id,created_by)
select school_id,id,auth.uid() from students;
do $$ begin
  assert (select count(*) = 1 from schools);
  assert (select count(*) = 1 from subscriptions);
  assert (select count(*) = 1 from daily_reports);
end $$;
select set_config('cdps.test_student', (select id::text from students), true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select public.onboard_school('Test B',null,null);
do $$ begin
  assert (select count(*) = 0 from students);
  assert (select count(*) = 0 from daily_reports);
  assert (select count(*) = 1 from schools where name = 'Test B');
  begin
    insert into daily_reports (school_id, student_id)
    values (get_user_school_id(), current_setting('cdps.test_student')::uuid);
    raise exception 'Expected the school/student constraint to reject this relation';
  exception when foreign_key_violation then null;
  end;
end $$;
reset role;
do $$ begin assert (select count(*) = 0 from schools where name = 'Retry A'); end $$;
rollback;
