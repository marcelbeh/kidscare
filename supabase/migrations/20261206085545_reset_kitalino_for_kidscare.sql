drop function if exists public.caro_initialize(jsonb, uuid);
drop function if exists public.caro_sync_cas(bigint, jsonb);
drop table if exists
  public.caro_app_data,
  public.caro_members,
  public.kc_medication_administrations,
  public.kc_medications,
  public.kc_symptom_entries,
  public.kc_temperature_entries,
  public.kc_care_notes,
  public.kc_illness_episodes,
  public.kc_children,
  public.kc_family_members,
  public.kc_families
cascade;
