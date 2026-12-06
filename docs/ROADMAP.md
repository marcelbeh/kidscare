# KidsCare implementation roadmap

## P1 — Foundation
- [x] Create private repository and application shell
- [x] Define product safety and privacy principles
- [x] Add React + TypeScript + Vite foundation
- [x] Add npm lockfile and install project dependencies
- [ ] Verify build in a runnable workspace
- [x] Add unit-test setup and CI workflow

## P2 — Data and offline foundation
- [x] Reset the former Kitalino application schema
- [x] Create the KidsCare core schema with RLS on every exposed application table
- [x] Add generated Supabase database types
- [x] Define Zod-validated domain input models
- [x] Add Dexie local database and a durable sync queue
- [x] Show offline, failed-sync, and conflict states for child-profile changes
- [x] Add typed Supabase client using public anon key only
- [ ] Implement sync processing, retry and conflict resolution
- [ ] Verify TypeScript, tests and production build in a runnable workspace

## P3 — Family and child profiles
- [x] Email authentication UI and session handling
- [x] Atomic family creation with owner membership
- [ ] Family invitations and member management
- [x] Child profile creation/listing with local IndexedDB persistence
- [x] Restrict cached child reads to a locally cached family membership for the current account
- [ ] Child profile editing/deletion and weight history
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
- [ ] Correct the existing owner family-delete policy before enabling family deletion
- [ ] Define and implement at-rest protection for sensitive IndexedDB data, including key lifecycle
- [ ] Test cross-account local cache isolation and offline access after membership revocation
- [ ] Verify data export and account deletion
- [ ] Ensure logs never contain health data
- [ ] GDPR/security review and release checklist

## Non-negotiable safeguards
- Never diagnose or infer medical conditions.
- Never generate medication doses, intervals or alternating schedules.
- Measurement methods are not interchangeable; store and display the selected method.
- Timer reminders mean only “recheck later”, never “medication may be administered”.
- Do not log health data or send it to analytics or third-party AI.
- Never expose service-role or secret keys in the browser.
