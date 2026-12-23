-- Parent portal stage C: report acknowledgements and private school-parent messages.
alter table public.daily_reports add constraint daily_reports_school_id_id_key unique (school_id, id);

create table public.parent_report_reads (
  school_id uuid not null,
  report_id uuid not null,
  student_id uuid not null,
  parent_id uuid not null,
  read_at timestamptz not null default now(),
  primary key (parent_id, report_id),
  foreign key (school_id, report_id) references public.daily_reports(school_id, id) on delete cascade,
  foreign key (school_id, student_id) references public.students(school_id, id) on delete cascade,
  foreign key (school_id, parent_id) references public.profiles(school_id, id) on delete cascade
);
alter table public.parent_report_reads enable row level security;
revoke all on public.parent_report_reads from public, anon, authenticated;
grant select, insert on public.parent_report_reads to authenticated;
create policy parent_reads_own_ack on public.parent_report_reads for select to authenticated
using (parent_id = auth.uid() and exists (
  select 1 from public.parent_student_links l where l.parent_id = auth.uid()
    and l.student_id = public.parent_report_reads.student_id and l.school_id = public.parent_report_reads.school_id
));
create policy parent_records_own_ack on public.parent_report_reads for insert to authenticated
with check (parent_id = auth.uid() and exists (
  select 1 from public.parent_student_links l where l.parent_id = auth.uid()
    and l.student_id = public.parent_report_reads.student_id and l.school_id = public.parent_report_reads.school_id
) and exists (
  select 1 from public.daily_reports r where r.id = public.parent_report_reads.report_id
    and r.student_id = public.parent_report_reads.student_id
    and r.school_id = public.parent_report_reads.school_id and r.status = 'published'
));

create table public.parent_messages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  parent_id uuid not null,
  sender_id uuid not null,
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  foreign key (school_id, student_id) references public.students(school_id, id) on delete cascade,
  foreign key (school_id, parent_id) references public.profiles(school_id, id) on delete cascade,
  foreign key (school_id, sender_id) references public.profiles(school_id, id) on delete cascade
);
create index parent_messages_thread on public.parent_messages(parent_id, student_id, created_at);
alter table public.parent_messages enable row level security;
revoke all on public.parent_messages from public, anon, authenticated;
grant select, insert on public.parent_messages to authenticated;
grant update (read_at) on public.parent_messages to authenticated;

create policy parent_or_school_reads_messages on public.parent_messages for select to authenticated
using (
  (parent_id = auth.uid() and exists (
    select 1 from public.parent_student_links l where l.parent_id = auth.uid()
      and l.student_id = public.parent_messages.student_id and l.school_id = public.parent_messages.school_id
  ))
  or (public.parent_messages.school_id = public.get_user_school_id() and exists (
    select 1 from public.parent_student_links l where l.parent_id = public.parent_messages.parent_id
      and l.student_id = public.parent_messages.student_id and l.school_id = public.parent_messages.school_id
  ) and exists (select 1 from public.profiles p where p.id = auth.uid()
      and p.is_active and p.role in ('admin', 'guru')))
);
create policy linked_parent_or_staff_sends_message on public.parent_messages for insert to authenticated
with check (
  sender_id = auth.uid() and exists (
    select 1 from public.parent_student_links l where l.parent_id = public.parent_messages.parent_id
      and l.student_id = public.parent_messages.student_id and l.school_id = public.parent_messages.school_id
  ) and (
    (public.parent_messages.parent_id = auth.uid() and exists (select 1 from public.profiles p
      where p.id = auth.uid() and p.is_active and p.role = 'orang_tua'))
    or (public.parent_messages.school_id = public.get_user_school_id() and exists (select 1 from public.profiles p
      where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')))
  )
);
create policy receiver_marks_message_read on public.parent_messages for update to authenticated
using (public.parent_messages.sender_id <> auth.uid() and (
  (public.parent_messages.parent_id = auth.uid() and exists (select 1 from public.parent_student_links l
    where l.parent_id = auth.uid() and l.student_id = public.parent_messages.student_id
      and l.school_id = public.parent_messages.school_id))
  or (public.parent_messages.school_id = public.get_user_school_id() and exists (select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')))
)) with check (read_at is not null);

comment on table public.parent_report_reads is 'Read acknowledgements recorded by a linked parent for published reports.';
comment on table public.parent_messages is 'Private text messages between a linked parent and the school team.';

-- Include tenant id for authenticated portal writes without exposing unrelated school records.
drop function public.parent_portal_students();
create function public.parent_portal_students()
returns table(student_id uuid, student_name text, class_name text, school_name text, relationship text, school_id uuid)
language sql stable security definer set search_path = '' as $$
  select s.id, s.nama, c.nama, sc.name, l.relationship, l.school_id
  from public.parent_student_links l
  join public.students s on s.id = l.student_id and s.school_id = l.school_id
  join public.schools sc on sc.id = l.school_id
  left join public.classes c on c.id = s.class_id and c.school_id = s.school_id
  where l.parent_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active and p.role = 'orang_tua');
$$;
revoke all on function public.parent_portal_students() from public, anon;
grant execute on function public.parent_portal_students() to authenticated;
