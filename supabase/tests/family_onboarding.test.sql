begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic users exist only inside this rolled-back test transaction.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, is_sso_user, is_anonymous
) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-test@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'member-test@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), false, false);

select plan(15);

-- Anonymous clients cannot execute the RPC at all.
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select public.create_family_with_owner('Anonymous attempt')$$,
  '42501',
  null,
  'anonymous caller cannot create a family'
);

-- Authenticated RPC with no identity is also rejected.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select public.create_family_with_owner('No identity')$$,
  '42501',
  'Authentication required',
  'unauthenticated caller cannot create a family'
);

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$select public.create_family_with_owner('pgTAP family 00000000-0000-4000-8000-000000000001')$$,
  'authenticated user can create a family'
);
select is(
  (select fm.role from public.family_members fm join public.families f on f.id = fm.family_id
    where f.name = 'pgTAP family 00000000-0000-4000-8000-000000000001'),
  'owner',
  'creator is automatically the owner'
);
select ok(
  exists(select 1 from public.families where name = 'pgTAP family 00000000-0000-4000-8000-000000000001'
    and created_by = auth.uid()),
  'created_by is always the authenticated user'
);
select ok(
  exists(select 1 from public.families where name = 'pgTAP family 00000000-0000-4000-8000-000000000001'),
  'owner can read the newly created family'
);
select lives_ok(
  $$insert into public.families(name, created_by)
    values ('pgTAP direct family 00000000-0000-4000-8000-000000000001', auth.uid())$$,
  'direct authenticated family insert still succeeds under its RLS policy'
);
select is(
  (select fm.role from public.family_members fm join public.families f on f.id = fm.family_id
    where f.name = 'pgTAP direct family 00000000-0000-4000-8000-000000000001'),
  'owner',
  'every permitted family insert receives an owner atomically'
);
select throws_ok(
  $$insert into public.families(name, created_by)
    values ('pgTAP foreign creator', '00000000-0000-4000-8000-000000000002')$$,
  '42501',
  null,
  'authenticated user cannot create a family for another user'
);
select throws_ok(
  $$select public.create_family_with_owner('   ')$$,
  '22023',
  'Family name must contain between 1 and 120 characters',
  'empty family name is rejected'
);
select throws_ok(
  $$select public.create_family_with_owner(repeat('x', 121))$$,
  '22023',
  'Family name must contain between 1 and 120 characters',
  'overlong family name is rejected'
);

-- Force the second insert to fail. The RPC statement must roll back its first insert.
reset role;
select set_config('test.family_id', (
  select id::text from public.families
  where name = 'pgTAP family 00000000-0000-4000-8000-000000000001'
), true);
create function private.test_reject_owner_insert()
returns trigger
language plpgsql
set search_path = ''
as $test$
begin
  if new.role = 'owner' then
    raise exception 'forced owner insert failure';
  end if;
  return new;
end;
$test$;
create trigger test_reject_owner_insert
before insert on public.family_members
for each row execute function private.test_reject_owner_insert();
set local role authenticated;
select throws_ok(
  $$select public.create_family_with_owner('Must roll back')$$,
  'P0001',
  'forced owner insert failure',
  'owner assignment failure is reported'
);
reset role;
drop trigger test_reject_owner_insert on public.family_members;
drop function private.test_reject_owner_insert();
select is(
  (select count(*)::integer from public.families where name = 'Must roll back'),
  0,
  'family insert is rolled back when owner assignment fails'
);

-- A second authenticated user cannot add themselves as owner or alter the first user's family.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
select throws_ok(
  $$insert into public.family_members(family_id, user_id, role)
    values (current_setting('test.family_id')::uuid, auth.uid(), 'owner')$$,
  '42501',
  null,
  'another user cannot take over a family'
);
update public.families set name = 'Hijacked'
where id = current_setting('test.family_id')::uuid;
reset role;
select is(
  (select count(*)::integer from public.families
    where id = current_setting('test.family_id')::uuid
      and name = 'pgTAP family 00000000-0000-4000-8000-000000000001'),
  1,
  'ordinary user cannot modify a foreign family'
);

select * from finish();
rollback;
