-- INSERT ... RETURNING is subject to the table's SELECT policy. Before the
-- owner membership exists, families_select_member intentionally hides this
-- new row, so RETURNING id makes an otherwise valid insert fail RLS.
-- Allocate the UUID first and use it for both inserts instead. The function
-- remains SECURITY INVOKER; existing RLS checks still authorize each write.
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

  insert into public.families(id, name, created_by)
  values (new_family_id, btrim(family_name), creator_id);

  insert into public.family_members(family_id, user_id, role)
  values (new_family_id, creator_id, 'owner');

  return new_family_id;
end;
$function$;

revoke all on function public.create_family_with_owner(text) from public, anon;
grant execute on function public.create_family_with_owner(text) to authenticated;
