create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.families (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(btrim(name)) between 1 and 120),
 created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.family_members (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','member')),
 created_at timestamptz not null default now(), unique(family_id,user_id)
);
create index family_members_user_idx on public.family_members(user_id);

create table public.children (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 first_name text not null check (char_length(btrim(first_name)) between 1 and 80),
 last_name text check (last_name is null or char_length(last_name)<=80),
 date_of_birth date, profile_image_path text,
 notes text check (notes is null or char_length(notes)<=5000),
 created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 deleted_at timestamptz, unique(id,family_id)
);
create index children_family_updated_idx on public.children(family_id,updated_at desc);

create table public.weight_entries (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 weight_kg numeric(7,3) not null check(weight_kg>0 and weight_kg<=500),
 measured_at timestamptz not null, note text check(note is null or char_length(note)<=1000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade
);
create index weight_child_time_idx on public.weight_entries(child_id,measured_at desc);

create table public.illness_episodes (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 title text not null check(char_length(btrim(title)) between 1 and 120),
 started_at timestamptz not null, ended_at timestamptz,
 notes text check(notes is null or char_length(notes)<=10000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 check(ended_at is null or ended_at>=started_at),
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade,
 unique(id,child_id,family_id)
);
create index illness_child_started_idx on public.illness_episodes(child_id,started_at desc);

create table public.temperature_entries (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 illness_id uuid, value_celsius numeric(4,2) not null check(value_celsius between 25 and 45),
 method text not null check(method in ('ear','forehead','rectal','oral','armpit','other')),
 measured_at timestamptz not null, note text check(note is null or char_length(note)<=1000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade,
 foreign key(illness_id,child_id,family_id) references public.illness_episodes(id,child_id,family_id) on delete set null (illness_id)
);
create index temperature_child_time_idx on public.temperature_entries(child_id,measured_at desc);

create table public.symptom_entries (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 illness_id uuid, symptom text not null check(char_length(btrim(symptom)) between 1 and 120),
 severity text check(severity is null or severity in ('mild','moderate','severe')),
 observed_at timestamptz not null, note text check(note is null or char_length(note)<=2000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade,
 foreign key(illness_id,child_id,family_id) references public.illness_episodes(id,child_id,family_id) on delete set null (illness_id)
);
create index symptom_child_time_idx on public.symptom_entries(child_id,observed_at desc);

create table public.medications (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 name text not null check(char_length(btrim(name)) between 1 and 120),
 active_ingredient text check(active_ingredient is null or char_length(active_ingredient)<=120),
 concentration text check(concentration is null or char_length(concentration)<=120),
 form text check(form is null or char_length(form)<=80),
 note text check(note is null or char_length(note)<=2000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade,
 unique(id,child_id,family_id)
);
create index medications_child_idx on public.medications(child_id);

create table public.medication_administrations (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 medication_id uuid not null, illness_id uuid, administered_at timestamptz not null,
 recorded_amount numeric(10,3) check(recorded_amount is null or recorded_amount>0),
 amount_unit text check(amount_unit is null or char_length(amount_unit)<=40),
 source_type text check(source_type is null or source_type in ('package','doctor','other')),
 source_note text check(source_note is null or char_length(source_note)<=1000),
 note text check(note is null or char_length(note)<=2000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade,
 foreign key(medication_id,child_id,family_id) references public.medications(id,child_id,family_id) on delete cascade,
 foreign key(illness_id,child_id,family_id) references public.illness_episodes(id,child_id,family_id) on delete set null (illness_id)
);
create index med_admin_child_time_idx on public.medication_administrations(child_id,administered_at desc);

create table public.care_notes (
 id uuid primary key default gen_random_uuid(), family_id uuid not null, child_id uuid not null,
 illness_id uuid, title text check(title is null or char_length(title)<=120),
 body text not null check(char_length(btrim(body)) between 1 and 10000),
 recorded_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(child_id,family_id) references public.children(id,family_id) on delete cascade,
 foreign key(illness_id,child_id,family_id) references public.illness_episodes(id,child_id,family_id) on delete set null (illness_id)
);
create index care_notes_child_recorded_idx on public.care_notes(child_id,recorded_at desc);

create function private.is_family_member(target_family_id uuid) returns boolean
language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.family_members fm where fm.family_id=target_family_id and fm.user_id=(select auth.uid())) $$;
create function private.is_family_admin(target_family_id uuid) returns boolean
language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.family_members fm where fm.family_id=target_family_id and fm.user_id=(select auth.uid()) and fm.role in ('owner','admin')) $$;
revoke all on function private.is_family_member(uuid) from public,anon;
revoke all on function private.is_family_admin(uuid) from public,anon;
grant execute on function private.is_family_member(uuid),private.is_family_admin(uuid) to authenticated;

create function public.set_updated_at() returns trigger language plpgsql set search_path=''
as $$ begin new.updated_at=now(); return new; end $$;
revoke all on function public.set_updated_at() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['families','children','weight_entries','illness_episodes','temperature_entries','symptom_entries','medications','medication_administrations','care_notes'] loop
  execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',t);
 end loop;
end $$;

do $$ declare t text; begin
 foreach t in array array['families','family_members','children','weight_entries','illness_episodes','temperature_entries','symptom_entries','medications','medication_administrations','care_notes'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 end loop;
end $$;

create policy families_select_member on public.families for select to authenticated using((select private.is_family_member(id)));
create policy families_insert_creator on public.families for insert to authenticated with check(created_by=(select auth.uid()));
create policy families_update_admin on public.families for update to authenticated using((select private.is_family_admin(id))) with check((select private.is_family_admin(id)));
create policy families_delete_owner on public.families for delete to authenticated using(exists(select 1 from public.family_members fm where fm.family_id=id and fm.user_id=(select auth.uid()) and fm.role='owner'));

create policy family_members_select_family on public.family_members for select to authenticated using(user_id=(select auth.uid()) or (select private.is_family_member(family_id)));
create policy family_members_insert_owner_self on public.family_members for insert to authenticated with check(user_id=(select auth.uid()) and role='owner' and exists(select 1 from public.families f where f.id=family_id and f.created_by=(select auth.uid())));
create policy family_members_delete_admin on public.family_members for delete to authenticated using((select private.is_family_admin(family_id)) and role<>'owner');

do $$ declare t text; begin
 foreach t in array array['children','weight_entries','illness_episodes','temperature_entries','symptom_entries','medications','medication_administrations','care_notes'] loop
  execute format('create policy %I on public.%I for select to authenticated using((select private.is_family_member(family_id)))',t||'_select_member',t);
  execute format('create policy %I on public.%I for insert to authenticated with check((select private.is_family_member(family_id)))',t||'_insert_member',t);
  execute format('create policy %I on public.%I for update to authenticated using((select private.is_family_member(family_id))) with check((select private.is_family_member(family_id)))',t||'_update_member',t);
  execute format('create policy %I on public.%I for delete to authenticated using((select private.is_family_admin(family_id)))',t||'_delete_admin',t);
 end loop;
end $$;

comment on table public.medication_administrations is 'Historical caregiver-entered administration record only. Not a dosing engine; no dose or interval recommendations.';
comment on column public.temperature_entries.method is 'Original measurement method. Never convert values between methods.';
