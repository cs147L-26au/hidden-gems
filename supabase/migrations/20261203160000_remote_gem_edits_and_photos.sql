insert into storage.buckets (id, name, public)
values ('gem-photos', 'gem-photos', false)
on conflict (id) do update set public = false;

alter table public.gems enable row level security;
alter table public.gem_collections enable row level security;

drop policy if exists gems_select_owner_or_collected on public.gems;
create policy gems_select_owner_or_collected
on public.gems
for select
to authenticated
using (
  author_id = (select auth.uid())
  or exists (
    select 1
    from public.gem_collections gc
    where gc.gem_id = gems.id
      and gc.user_id = (select auth.uid())
  )
);

drop policy if exists gems_select_owner_or_collected_restrictive on public.gems;
create policy gems_select_owner_or_collected_restrictive
on public.gems
as restrictive
for select
to authenticated
using (
  author_id = (select auth.uid())
  or exists (
    select 1
    from public.gem_collections gc
    where gc.gem_id = gems.id
      and gc.user_id = (select auth.uid())
  )
);

drop policy if exists gems_insert_own on public.gems;
create policy gems_insert_own
on public.gems
for insert
to authenticated
with check (author_id = (select auth.uid()));

drop policy if exists gems_insert_own_restrictive on public.gems;
create policy gems_insert_own_restrictive
on public.gems
as restrictive
for insert
to authenticated
with check (author_id = (select auth.uid()));

drop policy if exists gems_update_own on public.gems;
create policy gems_update_own
on public.gems
for update
to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));

drop policy if exists gems_update_own_restrictive on public.gems;
create policy gems_update_own_restrictive
on public.gems
as restrictive
for update
to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));

drop policy if exists gems_delete_own on public.gems;
create policy gems_delete_own
on public.gems
for delete
to authenticated
using (author_id = (select auth.uid()));

drop policy if exists gems_delete_own_restrictive on public.gems;
create policy gems_delete_own_restrictive
on public.gems
as restrictive
for delete
to authenticated
using (author_id = (select auth.uid()));

drop policy if exists gem_collections_select_own on public.gem_collections;
create policy gem_collections_select_own
on public.gem_collections
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists gem_collections_select_own_restrictive on public.gem_collections;
create policy gem_collections_select_own_restrictive
on public.gem_collections
as restrictive
for select
to authenticated
using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.gems to authenticated;
grant select on public.gem_collections to authenticated;

drop policy if exists gem_photos_read_owner_or_collected on storage.objects;
create policy gem_photos_read_owner_or_collected
on storage.objects
for select
to authenticated
using (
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
);

drop policy if exists gem_photos_read_owner_or_collected_restrictive on storage.objects;
create policy gem_photos_read_owner_or_collected_restrictive
on storage.objects
as restrictive
for select
to authenticated
using (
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
);

drop policy if exists gem_photos_upload_own on storage.objects;
create policy gem_photos_upload_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'gem-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.gems g
    where g.id::text = (storage.foldername(name))[2]
      and g.author_id = (select auth.uid())
  )
);

drop policy if exists gem_photos_upload_own_restrictive on storage.objects;
create policy gem_photos_upload_own_restrictive
on storage.objects
as restrictive
for insert
to authenticated
with check (
  bucket_id = 'gem-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.gems g
    where g.id::text = (storage.foldername(name))[2]
      and g.author_id = (select auth.uid())
  )
);

drop policy if exists gem_photos_delete_own on storage.objects;
create policy gem_photos_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'gem-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists gem_photos_delete_own_restrictive on storage.objects;
create policy gem_photos_delete_own_restrictive
on storage.objects
as restrictive
for delete
to authenticated
using (
  bucket_id = 'gem-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
