# KidsCare implementation roadmap

## P1 — Foundation
- [x] Create private repository and application shell
- [x] Define product safety and privacy principles
- [x] Add React + TypeScript + Vite foundation
- [ ] Install dependencies and verify build in a runnable workspace
- [ ] Add linting, unit-test setup and CI

## P2 — Data and offline foundation
- [ ] Inspect existing `kc_*` schemas and policies in the linked Supabase project
- [ ] Define typed domain models and validation schemas
- [ ] Add Dexie local database and repository layer
- [ ] Add Supabase client using public anon key only
- [ ] Design safe sync and conflict handling

## P3 — Family and child profiles
- [ ] Authentication and family membership
- [ ] Child profile CRUD and weight history
- [ ] Secure invitations with server-side authorization

## P4 — Health documentation
- [ ] Illness episodes and care notes
- [ ] Temperature log with original measurement method preserved
- [ ] Symptom log and timeline
- [ ] Medication catalogue and administration history without dosing advice

## P5 — Reporting
- [ ] A4 doctor report PDF
- [ ] Accessible charts and printable timeline

## P6 — PWA and reliability
- [ ] Installable PWA and offline shell
- [ ] Offline entry, sync queue and conflict UX
- [ ] Automated tests including offline and authorization cases

## P7 — Security and release
- [ ] Review RLS for every table and RPC
- [ ] Verify data export and account deletion
- [ ] Ensure logs never contain health data
- [ ] GDPR/security review and release checklist

## Non-negotiable safeguards
- Never diagnose or infer medical conditions.
- Never generate medication doses, intervals or alternating schedules.
- Measurement methods are not interchangeable; store and display the selected method.
- Timer reminders mean only “recheck later”, never “medication may be administered”.
- Additive database migrations only; preserve existing `kc_*` data and unrelated `caro_*` tables.
