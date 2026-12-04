alter table public.profiles enable row level security;

drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated
on public.profiles
for select
to authenticated
using (true);

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self
on public.profiles
for insert
to authenticated
with check (id = (select auth.uid()));

drop policy if exists profiles_insert_self_restrictive on public.profiles;
create policy profiles_insert_self_restrictive
on public.profiles
as restrictive
for insert
to authenticated
with check (id = (select auth.uid()));

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists profiles_update_self_restrictive on public.profiles;
create policy profiles_update_self_restrictive
on public.profiles
as restrictive
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;
