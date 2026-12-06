# KidsCare

A privacy-first, offline-capable family health record for children.

## Product principles
- Record keeping, not diagnosis or treatment advice.
- Temperature values are stored with their original measurement method; methods are never auto-converted.
- Medication records document what a caregiver entered or recorded. The app does not calculate doses, recommend intervals, or suggest alternating medicines.
- Offline-first data entry with an explicit sync queue and visible sync state.
- Family data is protected by Supabase Auth and row-level security.
- No analytics, advertising, or third-party AI.

## Stack
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Supabase, Dexie, React Hook Form, Zod, Recharts, Vitest and Playwright.

## Supabase
Project: `kitalono-lite` (EU Central / Frankfurt).

The previous Kitalino application schema was removed. KidsCare now has its own schema, created through the SQL migrations in `supabase/migrations`. The current core tables cover families, family membership, children, weight records, illness episodes, temperature records, symptoms, medication records, medication administration history and care notes.

All application tables in the exposed `public` schema have RLS enabled. Family access is checked through narrowly scoped helper functions in the non-exposed `private` schema. The browser uses only the public anon/publishable key; never expose a service-role or secret key.

Required client environment:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Copy `.env.example` to `.env.local` for local development.

## Development
```bash
npm install
npm run dev
npm run typecheck
npm run test
npm run build
```

## Current status
- Database reset and KidsCare core schema applied to the Frankfurt project.
- Generated Supabase TypeScript types are committed.
- Zod input schemas, Dexie offline database and sync queue foundation are in place.
- Email sign-in/registration screens, atomic family creation, child profile creation/listing and a local pending-sync queue are implemented. Child profile editing/deletion, family invitations and complete conflict-aware sync are not implemented yet.
- Build and tests still need to be executed in a runnable workspace.
