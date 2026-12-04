do $migration$
declare
  v_id_att smallint;
begin
  select attnum
  into v_id_att
  from pg_attribute
  where attrelid = 'public.gems'::regclass
    and attname = 'id'
    and not attisdropped;

  if v_id_att is null then
    raise exception 'public.gems must have an id column before enforcing unique gem IDs';
  end if;

  if exists (select 1 from public.gems where id is null) then
    raise exception 'public.gems has null IDs; assign IDs before enforcing unique gem IDs';
  end if;

  if exists (
    select id
    from public.gems
    group by id
    having count(*) > 1
  ) then
    raise exception 'public.gems has duplicate IDs; resolve them before enforcing unique gem IDs';
  end if;

  alter table public.gems alter column id set not null;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.gems'::regclass
      and contype in ('p', 'u')
      and conkey = array[v_id_att]::smallint[]
  ) then
    alter table public.gems
      add constraint gems_id_uuid_unique unique (id);
  end if;
end
$migration$;
