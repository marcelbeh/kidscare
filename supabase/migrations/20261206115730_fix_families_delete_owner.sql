-- Correct the owner-only family delete check without changing table data or schema.
drop policy if exists families_delete_owner on public.families;

create policy families_delete_owner
on public.families
for delete
to authenticated
using (
  exists (
    select 1
    from public.family_members fm
    where fm.family_id = families.id
      and fm.user_id = (select auth.uid())
      and fm.role = 'owner'
  )
);
