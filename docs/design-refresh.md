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

TypeScript project build (`tsc -b`) completed. Vite bundling could not run because macOS rejected the installed native Rollup binary due to a code-signing Team ID mismatch. The package manager also could not reach npm registry to repair dependencies. No deployment target or publishing credentials are configured in this workspace, so the change is prepared locally but not published.

## Logo

- Replaced the previous icon with a scalable SVG based on the provided FEVERLY reference: rounded navy-to-blue gradient, coral heart outline, and a dynamic ECG line. No thermometer or wordmark appears in the app icon.
- Reused the SVG for the browser favicon, iOS home screen icon, and maskable PWA manifest icon. Updated browser and PWA chrome to the app's navy background.

## Dashboard medication timers

- Added separate Paracetamol and Ibuprofen countdown cards for every child, with the last saved intake, the child's configured minimum interval, and its earliest timestamp. No interval is prefilled; a timer remains unset until the family configures it.
- Countdown and elapsed progress recalculate every second from persisted administration timestamps and refresh on foreground return. An elapsed interval is labeled “Mindestabstand erreicht”; no dose or intake is recommended.
- Added unit coverage for remaining-time calculations, elapsed status, missing data, and the hours:minutes:seconds display.
