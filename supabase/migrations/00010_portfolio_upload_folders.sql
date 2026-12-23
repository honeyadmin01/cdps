-- Portfolio media paths use: school_id/upload_date/student_id/file_name.
drop policy if exists portfolio_media_read on storage.objects;
create policy portfolio_media_read on storage.objects for select to authenticated
using (
  bucket_id = 'cdps-portfolios' and (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')
        and p.school_id::text = split_part(name, '/', 1)
    )
    or exists (
      select 1 from public.parent_student_links l
      join public.profiles p on p.id = l.parent_id and p.is_active and p.role = 'orang_tua'
      where l.parent_id = auth.uid()
        and l.school_id::text = split_part(name, '/', 1)
        and l.student_id::text = split_part(name, '/', 3)
    )
  )
);

drop policy if exists portfolio_media_upload on storage.objects;
create policy portfolio_media_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'cdps-portfolios'
  and split_part(name, '/', 2) ~ '^\d{4}-\d{2}-\d{2}$'
  and exists (
    select 1 from public.profiles p
    join public.students s on s.school_id = p.school_id
    where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')
      and p.school_id::text = split_part(name, '/', 1)
      and s.id::text = split_part(name, '/', 3)
  )
);

drop policy if exists portfolio_media_update on storage.objects;
create policy portfolio_media_update on storage.objects for update to authenticated
using (
  bucket_id = 'cdps-portfolios' and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')
      and p.school_id::text = split_part(name, '/', 1)
  )
) with check (
  bucket_id = 'cdps-portfolios' and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')
      and p.school_id::text = split_part(name, '/', 1)
  )
);

drop policy if exists portfolio_media_delete on storage.objects;
create policy portfolio_media_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'cdps-portfolios' and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')
      and p.school_id::text = split_part(name, '/', 1)
  )
);
