create or replace function public.create_family_with_owner(family_name text)
returns uuid
language plpgsql
security invoker
set search_path=''
as $$
declare
  new_family_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if family_name is null or char_length(btrim(family_name)) not between 1 and 120 then
    raise exception 'Family name must contain between 1 and 120 characters' using errcode='22023';
  end if;

  insert into public.families(name,created_by)
  values (btrim(family_name),(select auth.uid()))
  returning id into new_family_id;

  insert into public.family_members(family_id,user_id,role)
  values (new_family_id,(select auth.uid()),'owner');

  return new_family_id;
end;
$$;
revoke all on function public.create_family_with_owner(text) from public,anon;
grant execute on function public.create_family_with_owner(text) to authenticated;
