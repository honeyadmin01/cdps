create table public.parent_student_links (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  relationship text not null default 'Orang tua',
  consented_at timestamptz not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  primary key(parent_id, student_id),
  foreign key(school_id, parent_id) references public.profiles(school_id, id) on delete cascade,
  foreign key(school_id, student_id) references public.students(school_id, id) on delete cascade,
  foreign key(school_id, created_by) references public.profiles(school_id, id) on delete restrict
);
create index parent_student_links_student on public.parent_student_links(student_id);
alter table public.parent_student_links enable row level security;
revoke all on public.parent_student_links from public, anon, authenticated;
grant select on public.parent_student_links to authenticated;
create policy parent_reads_own_links on public.parent_student_links for select to authenticated
using (parent_id = auth.uid());
create policy admin_reads_school_links on public.parent_student_links for select to authenticated
using (school_id = public.get_user_school_id() and public.is_school_admin());

create table public.parent_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  email text not null,
  relationship text not null,
  token_hash text not null unique,
  consented_at timestamptz,
  created_by uuid not null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key(school_id, student_id) references public.students(school_id, id) on delete cascade,
  foreign key(school_id, created_by) references public.profiles(school_id, id) on delete restrict
);
create index parent_invitations_school on public.parent_invitations(school_id, created_at desc);
alter table public.parent_invitations enable row level security;
revoke all on public.parent_invitations from public, anon, authenticated;
grant select on public.parent_invitations to authenticated;
create policy admin_reads_invitations on public.parent_invitations for select to authenticated
using (school_id = public.get_user_school_id() and public.is_school_admin());

create function public.create_parent_invitation(student uuid, parent_email text, parent_relationship text)
returns table(invitation_id uuid, invite_token text)
language plpgsql security definer set search_path = '' as $$
declare raw_token text := encode(extensions.gen_random_bytes(32),'hex');
declare target_school uuid := public.get_user_school_id();
declare new_id uuid;
begin
  if target_school is null or not public.is_school_admin() then raise insufficient_privilege; end if;
  if nullif(trim(parent_email),'') is null then raise invalid_parameter_value; end if;
  if not exists(select 1 from public.students where id=student and school_id=target_school) then
    raise foreign_key_violation;
  end if;
  insert into public.parent_invitations(school_id,student_id,email,relationship,token_hash,consented_at,created_by)
  values(target_school,student,lower(trim(parent_email)),coalesce(nullif(trim(parent_relationship),''),'Orang tua'),
    encode(extensions.digest(raw_token,'sha256'),'hex'),null,auth.uid())
  returning id into new_id;
  return query select new_id,raw_token;
end;
$$;

create function public.accept_parent_invitation(invite_token text, parent_name text, consent boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
declare current_email text;
declare member public.profiles;
declare invitation public.parent_invitations;
declare linked integer := 0;
begin
  if current_user_id is null then raise insufficient_privilege; end if;
  if consent is distinct from true then raise insufficient_privilege; end if;
  select lower(email) into current_email from auth.users where id=current_user_id;
  if current_email is null then raise insufficient_privilege; end if;
  select * into strict invitation from public.parent_invitations
    where token_hash=encode(extensions.digest(invite_token,'sha256'),'hex')
    for update;
  if invitation.accepted_at is not null or invitation.expires_at <= now() then
    raise exception using errcode='22023', message='Undangan sudah dipakai atau kedaluwarsa.';
  end if;
  if current_email <> invitation.email then
    raise exception using errcode='42501', message='Email akun tidak cocok dengan undangan.';
  end if;
  if exists(select 1 from public.profiles p where p.id=current_user_id
    and p.school_id is not null and (p.role <> 'orang_tua' or p.school_id <> invitation.school_id)) then
    raise exception using errcode='42501', message='Akun sudah terdaftar pada peran atau sekolah lain.';
  end if;
  insert into public.profiles(id,school_id,role,nama,email,is_active)
  values(current_user_id,invitation.school_id,'orang_tua',coalesce(nullif(trim(parent_name),''),current_email),current_email,true)
  on conflict(id) do update set school_id=excluded.school_id,role='orang_tua',is_active=true,
    nama=coalesce(nullif(trim(parent_name),''),public.profiles.nama),email=current_email;
  insert into public.parent_student_links(parent_id,student_id,school_id,relationship,consented_at,created_by)
  values(current_user_id,invitation.student_id,invitation.school_id,invitation.relationship,now(),invitation.created_by)
  on conflict(parent_id,student_id) do nothing;
  update public.parent_invitations set accepted_at=now() where id=invitation.id;
  get diagnostics linked = row_count;
  return 1;
end;
$$;

create function public.parent_portal_students()
returns table(student_id uuid,student_name text,class_name text,school_name text,relationship text)
language sql stable security definer set search_path = '' as $$
  select s.id,s.nama,c.nama,sc.name,l.relationship
  from public.parent_student_links l
  join public.students s on s.id=l.student_id and s.school_id=l.school_id
  join public.schools sc on sc.id=l.school_id
  left join public.classes c on c.id=s.class_id and c.school_id=s.school_id
  where l.parent_id=auth.uid()
    and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active and p.role='orang_tua');
$$;
create function public.revoke_parent_link(parent uuid, student uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_school_admin() then raise insufficient_privilege; end if;
  delete from public.parent_student_links
    where parent_id=parent and student_id=student and school_id=public.get_user_school_id();
  if not found then raise no_data_found; end if;
end;
$$;
revoke all on function public.create_parent_invitation(uuid,text,text),
 public.accept_parent_invitation(text,text,boolean),public.parent_portal_students(),
 public.revoke_parent_link(uuid,uuid) from public,anon;
grant execute on function public.create_parent_invitation(uuid,text,text),
 public.accept_parent_invitation(text,text,boolean),public.parent_portal_students(),
 public.revoke_parent_link(uuid,uuid) to authenticated;

create policy parent_reads_linked_student on public.students for select to authenticated
using (exists(select 1 from public.parent_student_links l where l.parent_id=auth.uid()
  and l.student_id=students.id and l.school_id=students.school_id));
create policy parent_reads_published_reports on public.daily_reports for select to authenticated
using (status='published' and exists(select 1 from public.parent_student_links l
  where l.parent_id=auth.uid() and l.student_id=daily_reports.student_id and l.school_id=daily_reports.school_id));
create policy parent_reads_portfolios on public.portfolios for select to authenticated
using (exists(select 1 from public.parent_student_links l
  where l.parent_id=auth.uid() and l.student_id=portfolios.student_id and l.school_id=portfolios.school_id));
create policy parent_reads_classes on public.classes for select to authenticated
using (exists(select 1 from public.parent_student_links l join public.students s
  on s.id=l.student_id and s.school_id=l.school_id
  where l.parent_id=auth.uid() and s.class_id=classes.id and s.school_id=classes.school_id));
