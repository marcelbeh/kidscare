-- Authenticated clients currently have a creator-scoped INSERT grant on
-- families. Make owner assignment an invariant for every permitted insert,
-- including the create-family RPC, without adding SECURITY DEFINER code.
create or replace function private.assign_family_creator_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  creator_id uuid := (select auth.uid());
begin
  if creator_id is null or new.created_by is distinct from creator_id then
    raise exception 'Family creator must match the authenticated user' using errcode = '42501';
  end if;

  insert into public.family_members(family_id, user_id, role)
  values (new.id, creator_id, 'owner');

  return new;
end;
$function$;

revoke all on function private.assign_family_creator_owner() from public, anon;
grant execute on function private.assign_family_creator_owner() to authenticated;

drop trigger if exists families_assign_creator_owner on public.families;
create trigger families_assign_creator_owner
after insert on public.families
for each row execute function private.assign_family_creator_owner();

create or replace function public.create_family_with_owner(family_name text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  new_family_id uuid := gen_random_uuid();
  creator_id uuid := (select auth.uid());
begin
  if creator_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if family_name is null or char_length(btrim(family_name)) not between 1 and 120 then
    raise exception 'Family name must contain between 1 and 120 characters' using errcode = '22023';
  end if;

  -- Do not use RETURNING: before owner assignment, the SELECT policy hides
  -- the new row. The AFTER INSERT trigger creates the owner in this transaction.
  insert into public.families(id, name, created_by)
  values (new_family_id, btrim(family_name), creator_id);

  return new_family_id;
end;
$function$;

revoke all on function public.create_family_with_owner(text) from public, anon;
grant execute on function public.create_family_with_owner(text) to authenticated;
