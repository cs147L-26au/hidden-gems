alter table public.gems
  add column if not exists preview_photo_path text;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'gem-previews',
  'gem-previews',
  false,
  2097152,
  array['image/jpeg']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists gem_previews_server_only_restrictive on storage.objects;
create policy gem_previews_server_only_restrictive
on storage.objects
as restrictive
for all
to anon, authenticated
using (bucket_id <> 'gem-previews')
with check (bucket_id <> 'gem-previews');

grant select on public.gems to service_role;

grant update (preview_photo_path)
on public.gems
to service_role;

notify pgrst, 'reload schema';
