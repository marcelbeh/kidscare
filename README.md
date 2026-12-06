# KidsCare

A privacy-first, offline-capable family health record for children.

## Product principles
- Record keeping, not diagnosis or treatment advice.
- Temperature values are stored with their original measurement method; methods are never auto-converted.
- Medication information is informational only. No dosing recommendations or automatic administration intervals.
- Offline-first data entry with explicit sync state.
- Family data is protected by Supabase Auth and row-level security.
- No analytics, advertising, or third-party AI.

## Stack
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Supabase, Dexie, React Hook Form, Zod, Recharts, Vitest and Playwright.

## Supabase
Existing project: `kitalono-lite` (EU Central / Frankfurt).
Use additive migrations only. Do not drop or rename existing `kc_*` tables. Do not modify unrelated `caro_*` tables. Never expose a service-role key in the client.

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
Initial repository foundation. See `docs/ROADMAP.md` for the phased implementation plan.
