alter table public.gems
  add column if not exists song jsonb,
  add column if not exists voice_memo_path text,
  add column if not exists voice_memo_duration_sec double precision;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'gem-audio',
  'gem-audio',
  false,
  5242880,
  array['audio/aac', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists gem_audio_read_owner_or_collected on storage.objects;
create policy gem_audio_read_owner_or_collected
on storage.objects
for select
to authenticated
using (
  bucket_id = 'gem-audio'
  and exists (
    select 1
    from public.gems as g
    where g.voice_memo_path = storage.objects.name
      and (
        g.author_id = (select auth.uid())
        or exists (
          select 1
          from public.gem_collections as c
          where c.gem_id = g.id
            and c.user_id = (select auth.uid())
        )
      )
  )
);

drop policy if exists gem_audio_read_owner_or_collected_restrictive on storage.objects;
create policy gem_audio_read_owner_or_collected_restrictive
on storage.objects
as restrictive
for select
to authenticated
using (
  bucket_id <> 'gem-audio'
  or (
    bucket_id = 'gem-audio'
    and exists (
      select 1
      from public.gems as g
      where g.voice_memo_path = storage.objects.name
        and (
          g.author_id = (select auth.uid())
          or exists (
            select 1
            from public.gem_collections as c
            where c.gem_id = g.id
              and c.user_id = (select auth.uid())
          )
        )
    )
  )
);

drop policy if exists gem_audio_upload_own on storage.objects;
create policy gem_audio_upload_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'gem-audio'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.gems as g
    where g.id::text = (storage.foldername(name))[2]
      and g.author_id = (select auth.uid())
  )
);

drop policy if exists gem_audio_upload_own_restrictive on storage.objects;
create policy gem_audio_upload_own_restrictive
on storage.objects
as restrictive
for insert
to authenticated
with check (
  bucket_id <> 'gem-audio'
  or (
    bucket_id = 'gem-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.gems as g
      where g.id::text = (storage.foldername(name))[2]
        and g.author_id = (select auth.uid())
    )
  )
);

drop policy if exists gem_audio_delete_own on storage.objects;
create policy gem_audio_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'gem-audio'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists gem_audio_delete_own_restrictive on storage.objects;
create policy gem_audio_delete_own_restrictive
on storage.objects
as restrictive
for delete
to authenticated
using (
  bucket_id <> 'gem-audio'
  or (
    bucket_id = 'gem-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
);

drop function if exists public.get_visible_gems(double precision, double precision);

create function public.get_visible_gems(
  p_latitude double precision,
  p_longitude double precision
)
returns table (
  id uuid,
  title text,
  description text,
  location_label text,
  latitude double precision,
  longitude double precision,
  address text,
  tags text[],
  author_id uuid,
  created_at timestamp with time zone,
  is_owner boolean,
  is_collected boolean,
  username text,
  avatar_path text,
  song jsonb,
  voice_memo_path text,
  voice_memo_duration_sec double precision
)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if (p_latitude is null) <> (p_longitude is null) then
    raise exception 'Latitude and longitude must both be provided or both be NULL';
  end if;

  if p_latitude is not null and (
    p_latitude not between -90 and 90
    or p_longitude not between -180 and 180
  ) then
    raise exception 'Invalid coordinates';
  end if;

  return query
  select
    g.id::uuid,
    g.title::text,
    case
      when coalesce(g.author_id = v_user_id, false)
        or exists (
          select 1
          from public.gem_collections as c
          where c.gem_id = g.id and c.user_id = v_user_id
        )
      then g.description
      else ''::text
    end,
    g.location_label::text,
    g.latitude::double precision,
    g.longitude::double precision,
    g.address::text,
    g.tags::text[],
    g.author_id::uuid,
    g.created_at::timestamptz,
    coalesce(g.author_id = v_user_id, false),
    exists (
      select 1
      from public.gem_collections as c
      where c.gem_id = g.id and c.user_id = v_user_id
    ),
    p.username::text,
    p.avatar_path::text,
    case
      when coalesce(g.author_id = v_user_id, false)
        or exists (
          select 1
          from public.gem_collections as c
          where c.gem_id = g.id and c.user_id = v_user_id
        )
      then g.song
      else null::jsonb
    end,
    case
      when coalesce(g.author_id = v_user_id, false)
        or exists (
          select 1
          from public.gem_collections as c
          where c.gem_id = g.id and c.user_id = v_user_id
        )
      then g.voice_memo_path
      else null::text
    end,
    case
      when coalesce(g.author_id = v_user_id, false)
        or exists (
          select 1
          from public.gem_collections as c
          where c.gem_id = g.id and c.user_id = v_user_id
        )
      then g.voice_memo_duration_sec
      else null::double precision
    end
  from public.gems as g
  left join public.profiles as p on p.id = g.author_id
  order by g.created_at desc;
end;
$function$;

revoke all on function public.get_visible_gems(double precision, double precision) from public;
grant execute on function public.get_visible_gems(double precision, double precision) to authenticated;

notify pgrst, 'reload schema';
