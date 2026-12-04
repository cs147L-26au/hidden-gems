do $migration$
begin
  if not exists (
    select 1
    from pg_constraint as c
    join pg_attribute as source_column
      on source_column.attrelid = c.conrelid
     and source_column.attname = 'id'
     and source_column.attnum > 0
     and not source_column.attisdropped
    join pg_attribute as target_column
      on target_column.attrelid = c.confrelid
     and target_column.attname = 'id'
     and target_column.attnum > 0
     and not target_column.attisdropped
    where c.conrelid = 'public.profiles'::regclass
      and c.confrelid = 'auth.users'::regclass
      and c.contype = 'f'
      and c.conkey = array[source_column.attnum]::smallint[]
      and c.confkey = array[target_column.attnum]::smallint[]
  ) then
    alter table public.profiles
      add constraint profiles_id_auth_users_fkey
      foreign key (id)
      references auth.users (id)
      on delete cascade
      not valid;
  end if;

  if not exists (
    select 1
    from pg_constraint as c
    join pg_attribute as source_column
      on source_column.attrelid = c.conrelid
     and source_column.attname = 'author_id'
     and source_column.attnum > 0
     and not source_column.attisdropped
    join pg_attribute as target_column
      on target_column.attrelid = c.confrelid
     and target_column.attname = 'id'
     and target_column.attnum > 0
     and not target_column.attisdropped
    where c.conrelid = 'public.gems'::regclass
      and c.confrelid = 'public.profiles'::regclass
      and c.contype = 'f'
      and c.conkey = array[source_column.attnum]::smallint[]
      and c.confkey = array[target_column.attnum]::smallint[]
  ) then
    alter table public.gems
      add constraint gems_author_id_profiles_fkey
      foreign key (author_id)
      references public.profiles (id)
      not valid;
  end if;
end;
$migration$;
