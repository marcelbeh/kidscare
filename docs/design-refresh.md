# FEVERLY: Understated Dark Premium

- Reworked the shared app styling around navy `#111827`, card `#202B40`, warm white `#F5F3F0`, coral `#FF817D`, violet `#8B80D9`, and blue `#6498D5`.
- Added a family dashboard overview with child profiles and quick links to measurement, medication, and PDF report views. Health details continue to come from each child's existing records.
- Updated the temperature plot with a filled curve, 12/24 reading filters, labeled measurements, time labels, and colored medication markers.
- Kept existing Supabase queries, authentication, RLS, and schema untouched.

## Verification

TypeScript project build (`tsc -b`) completed. Vite bundling could not run because macOS rejected the installed native Rollup binary due to a code-signing Team ID mismatch. The package manager also could not reach npm registry to repair dependencies. No deployment target or publishing credentials are configured in this workspace, so the change is prepared locally but not published.
