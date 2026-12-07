# LEMA – Fieber im Blick

- Reworked the shared styling around midnight navy, dark blue-violet cards, warm white, coral, and fox orange.
- The dashboard is limited to family context, active timers, and the two measurement and medication shortcuts. Data entry is kept in the corresponding navigation areas.
- Updated the temperature plot with a filled curve, 12/24 reading filters, labeled measurements, time labels, and colored medication markers.
- Illness symptom checklists support custom items and notes. Temperature readings, administrations, symptoms, notes, and illness episodes have scoped edit and confirmed soft-delete actions; reports include illness symptoms and notes.
- Kept existing Supabase queries, authentication, RLS, and schema untouched.

## Data safety

The deployed schema already contains symptom and care-note tables, scoped family keys, RLS, and soft-delete columns. This implementation uses those existing structures and does not add a migration. Deleting an illness detaches its linked entries, preserving them in the child's history while removing them from that illness report.

## Verification

The TypeScript project check (`tsc -b`) passes locally. Local Vitest and Vite execution are blocked by macOS rejecting the installed native Rollup binary because its code-signing Team ID does not match the process. GitHub Actions runs tests and the production build before deploying Pages.

## Markenauftritt

- Das LEMA-Design nutzt Midnight Navy, dunkle Blau-Violett-Flächen, Korallrot und Fuchsorange.
- Ein skalierbares Fuchspaar-Icon dient als App-Logo, Favicon und PWA-Icon; Emma und Leni erhalten passende Fuchs-Avatare. Browser- und Statusleisten verwenden denselben Midnight-Navy-Ton.

## Dashboard medication timers

- The dashboard shows only currently running Paracetamol and Ibuprofen timers, separated by child. Each countdown uses the fixed six-hour interval and is rebuilt from saved administration timestamps on load. Expired timers disappear.
- The dashboard keeps family context and two quick actions. Child profiles, fever tracking, medication history, and PDF reports each have their own navigation view; forms are kept out of the dashboard.
- Unit coverage checks the six-hour threshold, expiry, missing timestamps, and hours:minutes:seconds formatting.
