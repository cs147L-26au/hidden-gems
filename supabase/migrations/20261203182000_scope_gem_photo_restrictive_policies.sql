drop policy if exists gem_photos_read_owner_or_collected_restrictive on storage.objects;
create policy gem_photos_read_owner_or_collected_restrictive
on storage.objects
as restrictive
for select
to authenticated
using (
  bucket_id <> 'gem-photos'
  or (
    bucket_id = 'gem-photos'
    and exists (
      select 1
      from public.gems g
      where g.photo_path = storage.objects.name
        and (
          g.author_id = (select auth.uid())
          or exists (
            select 1
            from public.gem_collections gc
            where gc.gem_id = g.id
              and gc.user_id = (select auth.uid())
          )
        )
    )
  )
);

drop policy if exists gem_photos_upload_own_restrictive on storage.objects;
create policy gem_photos_upload_own_restrictive
on storage.objects
as restrictive
for insert
to authenticated
with check (
  bucket_id <> 'gem-photos'
  or (
    bucket_id = 'gem-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.gems g
      where g.id::text = (storage.foldername(name))[2]
        and g.author_id = (select auth.uid())
    )
  )
);

drop policy if exists gem_photos_delete_own_restrictive on storage.objects;
create policy gem_photos_delete_own_restrictive
on storage.objects
as restrictive
for delete
to authenticated
using (
  bucket_id <> 'gem-photos'
  or (
    bucket_id = 'gem-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
);
