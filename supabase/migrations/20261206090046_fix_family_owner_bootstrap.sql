create or replace function private.is_family_creator(target_family_id uuid)
returns boolean
language sql stable security definer set search_path=''
as $$
  select exists(
    select 1 from public.families f
    where f.id=target_family_id and f.created_by=(select auth.uid())
  )
$$;
revoke all on function private.is_family_creator(uuid) from public,anon;
grant execute on function private.is_family_creator(uuid) to authenticated;

drop policy if exists family_members_insert_owner_self on public.family_members;
create policy family_members_insert_owner_self on public.family_members
for insert to authenticated
with check (
  user_id=(select auth.uid())
  and role='owner'
  and (select private.is_family_creator(family_id))
);
