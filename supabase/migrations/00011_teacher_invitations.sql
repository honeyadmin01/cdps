create table public.teacher_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  nama text not null,
  email text not null,
  token_hash text not null unique,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  foreign key (school_id, created_by) references public.profiles(school_id, id) on delete cascade
);
create index teacher_invitations_school on public.teacher_invitations(school_id, created_at desc);
alter table public.teacher_invitations enable row level security;
revoke all on public.teacher_invitations from public, anon, authenticated;
grant select on public.teacher_invitations to authenticated;
create policy admin_reads_teacher_invitations on public.teacher_invitations for select to authenticated
using (school_id = public.get_user_school_id() and public.is_school_admin());

create function public.create_teacher_invitation(teacher_name text, teacher_email text)
returns table(invitation_id uuid, invite_token text)
language plpgsql security definer set search_path = '' as $$
declare
  raw_token text := encode(extensions.gen_random_bytes(32), 'hex');
  target_school uuid := public.get_user_school_id();
  max_teachers integer;
  teacher_count bigint;
  invite_count bigint;
  new_id uuid;
begin
  if target_school is null or not public.is_school_admin() then raise insufficient_privilege; end if;
  if nullif(btrim(teacher_name), '') is null or nullif(btrim(teacher_email), '') is null
    or position('@' in teacher_email) < 2 then raise invalid_parameter_value; end if;

  -- Serialize simultaneous invitations so the teacher quota cannot be exceeded.
  perform 1 from public.schools where id = target_school for update;

  select coalesce(max(s.max_teachers), 3) into max_teachers
    from public.subscriptions s where s.school_id = target_school
      and s.status in ('trial', 'active') and (s.expires_at is null or s.expires_at > now());
  select count(*) into teacher_count from public.profiles p
    where p.school_id = target_school and p.role = 'guru' and p.is_active;
  select count(*) into invite_count from public.teacher_invitations i
    where i.school_id = target_school and i.accepted_at is null and i.expires_at > now();
  if teacher_count + invite_count >= coalesce(max_teachers, 3) then
    raise exception using errcode = 'P5002', message = 'Kuota guru tercapai. Periksa kapasitas paket sekolah.';
  end if;

  insert into public.teacher_invitations(school_id, nama, email, token_hash, created_by)
  values(target_school, btrim(teacher_name), lower(btrim(teacher_email)),
    encode(extensions.digest(raw_token, 'sha256'), 'hex'), auth.uid())
  returning id into new_id;
  return query select new_id, raw_token;
end;
$$;

create function public.accept_teacher_invitation(invite_token text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  member public.profiles;
  invitation public.teacher_invitations;
begin
  if current_user_id is null then raise insufficient_privilege; end if;
  select lower(u.email) into current_email from auth.users u where u.id = current_user_id;
  if current_email is null then raise insufficient_privilege; end if;

  select * into strict invitation from public.teacher_invitations i
    where i.token_hash = encode(extensions.digest(invite_token, 'sha256'), 'hex') for update;
  if invitation.accepted_at is not null or invitation.expires_at <= now() then
    raise exception using errcode = '22023', message = 'Undangan guru sudah dipakai atau kedaluwarsa.';
  end if;
  if current_email <> invitation.email then
    raise exception using errcode = '42501', message = 'Email akun tidak cocok dengan email undangan guru.';
  end if;

  select * into member from public.profiles p where p.id = current_user_id for update;
  if found and member.school_id is not null
    and (member.role <> 'guru' or member.school_id <> invitation.school_id) then
    raise exception using errcode = '42501', message = 'Akun sudah terdaftar pada peran atau sekolah lain.';
  end if;

  insert into public.profiles(id, school_id, role, nama, email, is_active)
  values(current_user_id, invitation.school_id, 'guru', invitation.nama, current_email, true)
  on conflict(id) do update set school_id = excluded.school_id, role = 'guru',
    nama = invitation.nama, email = current_email, is_active = true;
  update public.teacher_invitations set accepted_at = now() where id = invitation.id;
end;
$$;

revoke all on function public.create_teacher_invitation(text, text),
  public.accept_teacher_invitation(text) from public, anon;
grant execute on function public.create_teacher_invitation(text, text),
  public.accept_teacher_invitation(text) to authenticated;
