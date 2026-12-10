# LEMA – Fieber im Blick.

A privacy-first, offline-capable family health record for children.

## Product principles
- Record keeping, not diagnosis or treatment advice.
- Temperature values are stored with their original measurement method; methods are never auto-converted.
- Medication records document caregiver entries. LEMA shows a fixed six-hour countdown and makes no dose or intake recommendation.
- Offline-first data entry with an explicit sync queue and visible sync state.
- Family data is protected by Supabase Auth and row-level security.
- No analytics, advertising, or third-party AI.

## Stack
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Supabase, Dexie, React Hook Form, Zod, Recharts, Vitest and Playwright.

## Supabase
Project: `kitalono-lite` (EU Central / Frankfurt).

The previous Kitalino application schema was removed. LEMA uses its own schema, created through the SQL migrations in `supabase/migrations`. The current core tables cover families, family membership, children, weight records, illness episodes, temperature records, symptoms, medication records, medication administration history and care notes.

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
- Child-profile sync now keeps local writes on network errors, separates failed writes from ID conflicts, and displays offline/sync states. Cached child reads require a family membership cached for the signed-in user.
- `package-lock.json` is committed and CI installs with `npm ci`; the workflow no longer edits dependencies or pushes commits.
- Local checks on the ChatGPT macOS Node runtime: TypeScript passes. Vitest, Vite dev startup, and production build are blocked before application code loads because macOS rejects Rollup's downloaded native addon under this Node runtime's code-signing policy. The Ubuntu GitHub Actions run is the cross-check for these commands.
- IndexedDB content is not encrypted at rest. Full cross-account cache lifecycle, membership-revocation handling, and conflict resolution UX remain on the release roadmap.

<!-- Schreibtest von Claude Code am 2026-12-10, kann gelöscht werden -->
