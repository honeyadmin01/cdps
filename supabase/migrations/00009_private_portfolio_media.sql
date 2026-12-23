insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cdps-portfolios',
  'cdps-portfolios',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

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
      where l.parent_id = auth.uid()
        and l.school_id::text = split_part(name, '/', 1)
        and l.student_id::text = split_part(name, '/', 2)
        and exists (
          select 1 from public.profiles p
          where p.id = auth.uid() and p.is_active and p.role = 'orang_tua'
        )
    )
  )
);

drop policy if exists portfolio_media_upload on storage.objects;
create policy portfolio_media_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'cdps-portfolios' and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role in ('admin', 'guru')
      and p.school_id::text = split_part(name, '/', 1)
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
