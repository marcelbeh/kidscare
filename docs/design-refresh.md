# FEVERLY: Understated Dark Premium

- Reworked the shared app styling around navy `#111827`, card `#202B40`, warm white `#F5F3F0`, coral `#FF817D`, violet `#8B80D9`, and blue `#6498D5`.
- Added a family dashboard overview with child profiles and quick links to measurement, medication, and PDF report views. Health details continue to come from each child's existing records.
- Updated the temperature plot with a filled curve, 12/24 reading filters, labeled measurements, time labels, and colored medication markers.
- The dashboard now shows each child's active illness, latest temperature, recent medication entries, and remaining timer time, with shortcuts to measurement, medication, symptom, and report views.
- Illness symptom checklists support custom items and notes. Temperature readings, administrations, symptoms, notes, and illness episodes have scoped edit and confirmed soft-delete actions; reports include illness symptoms and notes.
- Kept existing Supabase queries, authentication, RLS, and schema untouched.

## Data safety

The deployed schema already contains symptom and care-note tables, scoped family keys, RLS, and soft-delete columns. This implementation uses those existing structures and does not add a migration. Deleting an illness detaches its linked entries, preserving them in the child's history while removing them from that illness report.

## Verification

The TypeScript project check (`tsc -b`) passes locally. Local Vitest and Vite execution are blocked by macOS rejecting the installed native Rollup binary because its code-signing Team ID does not match the process. GitHub Actions runs tests and the production build before deploying Pages.

## Logo

- Replaced the previous icon with a scalable SVG based on the provided FEVERLY reference: rounded navy-to-blue gradient, coral heart outline, and a dynamic ECG line. No thermometer or wordmark appears in the app icon.
- Reused the SVG for the browser favicon, iOS home screen icon, and maskable PWA manifest icon. Updated browser and PWA chrome to the app's navy background.

## Dashboard medication timers

- The dashboard shows only currently running Paracetamol and Ibuprofen timers, separated by child. Each countdown uses the fixed six-hour interval and is rebuilt from saved administration timestamps on load. Expired timers disappear.
- The dashboard keeps family context and two quick actions. Child profiles, fever tracking, medication history, and PDF reports each have their own navigation view; forms are kept out of the dashboard.
- Unit coverage checks the six-hour threshold, expiry, missing timestamps, and hours:minutes:seconds formatting.
