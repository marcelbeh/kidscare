import type { Tables } from "../integrations/supabase/database.types";
import { childAvatarFor } from "../domain/child-avatar";
import { CHILD_AVATAR_ASSETS } from "../domain/child-avatar-assets";

type Child = Tables<"children">;
type Reading = Tables<"temperature_entries">;
type Medication = Tables<"medications">;
type Administration = Tables<"medication_administrations">;
type Illness = Tables<"illness_episodes">;
type Symptom = Tables<"symptom_entries">;
type CareNote = Tables<"care_notes">;

const methodLabels: Record<string, string> = {
  ear: "Ohr", forehead: "Stirn", rectal: "Rektal", oral: "Oral", armpit: "Achsel", other: "Andere",
};
const esc = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
const dateTime = (value: string) => new Date(value).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
const day = (value: string) => new Date(value).toLocaleDateString("de-DE");
const time = (value: string) => new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

export function getHealthReportData(child: Child, illness: Illness, allReadings: Reading[], medications: Medication[], allAdministrations: Administration[], allSymptoms: Symptom[] = [], allNotes: CareNote[] = []) {
  const start = new Date(illness.started_at).getTime();
  const end = illness.ended_at ? new Date(illness.ended_at).getTime() : Date.now();
  const sortBy = <T,>(timestamp: (item: T) => string) => (a: T, b: T) => +new Date(timestamp(a)) - +new Date(timestamp(b));
  const readings = allReadings.filter((row) => row.illness_id === illness.id && +new Date(row.measured_at) >= start && +new Date(row.measured_at) <= end).slice().sort(sortBy<Reading>((row) => row.measured_at));
  const administrations = allAdministrations.filter((row) => row.illness_id === illness.id && +new Date(row.administered_at) >= start && +new Date(row.administered_at) <= end).slice().sort(sortBy<Administration>((row) => row.administered_at));
  const symptoms = allSymptoms.filter((row) => row.illness_id === illness.id && +new Date(row.observed_at) >= start && +new Date(row.observed_at) <= end).slice().sort(sortBy<Symptom>((row) => row.observed_at));
  const notes = allNotes.filter((row) => row.illness_id === illness.id && +new Date(row.recorded_at) >= start && +new Date(row.recorded_at) <= end).slice().sort(sortBy<CareNote>((row) => row.recorded_at));
  return { child, illness, start, end, readings, medications, administrations, symptoms, notes };
}

export function buildHealthReportHtml(child: Child, illness: Illness, allReadings: Reading[], allMeds: Medication[], allAdministrations: Administration[], allSymptoms: Symptom[] = [], allNotes: CareNote[] = []) {
  const { start, end, readings, medications: medicationsInReport, administrations, symptoms, notes } = getHealthReportData(child, illness, allReadings, allMeds, allAdministrations, allSymptoms, allNotes);
  const medById = new Map(medicationsInReport.map((med) => [med.id, med]));
  const temps = readings.map((row) => Number(row.value_celsius));
  const min = Math.min(35, ...temps), max = Math.max(40, ...temps);
  const span = Math.max(1, end - start);
  const x = (value: string) => 64 + ((+new Date(value) - start) / span) * 700;
  const y = (value: number) => 228 - ((value - min) / (max - min || 1)) * 164;
  const polyline = readings.map((row) => `${x(row.measured_at)},${y(Number(row.value_celsius))}`).join(" ");
  const medicationMarkers = administrations.map((entry) => {
    const med = medById.get(entry.medication_id);
    const ingredient = `${med?.active_ingredient ?? ""} ${med?.name ?? ""}`.toLowerCase();
    const ibuprofen = ingredient.includes("ibuprofen");
    const color = ibuprofen ? "#2563eb" : ingredient.includes("paracetamol") ? "#dc2626" : "#64748b";
    const px = x(entry.administered_at);
    return `<line x1="${px}" x2="${px}" y1="45" y2="230" stroke="${color}" stroke-width="2" stroke-dasharray="5 4"/><circle cx="${px}" cy="34" r="5" fill="${color}"/><text x="${px}" y="24" text-anchor="middle" fill="${color}" font-size="10">${esc(med?.name ?? "Medikament")}</text>`;
  }).join("");
  const points = readings.map((row) => `<g><circle cx="${x(row.measured_at)}" cy="${y(Number(row.value_celsius))}" r="4"/><text x="${x(row.measured_at)}" y="${y(Number(row.value_celsius)) - 9}" text-anchor="middle" font-size="10">${Number(row.value_celsius).toFixed(1)}°</text><text x="${x(row.measured_at)}" y="244" text-anchor="middle" font-size="9">${esc(time(row.measured_at))}</text></g>`).join("");
  const chart = readings.length ? `<svg class="chart" viewBox="0 0 800 270" role="img" aria-label="Temperaturverlauf mit Temperaturwerten, Uhrzeiten und Medikamentenzeitpunkten"><line x1="64" y1="230" x2="764" y2="230" stroke="#94a3b8"/><line x1="64" y1="45" x2="64" y2="230" stroke="#94a3b8"/><text x="8" y="52">${max.toFixed(1)} °C</text><text x="8" y="230">${min.toFixed(1)} °C</text>${medicationMarkers}<polyline points="${polyline}" fill="none" stroke="#0f766e" stroke-width="3" stroke-linejoin="round"/>${points}<text x="64" y="263" font-size="10">${esc(day(illness.started_at))}</text><text x="764" y="263" text-anchor="end" font-size="10">${esc(day(illness.ended_at ?? new Date().toISOString()))}</text></svg>` : `<p class="empty">Keine Temperaturmessungen in diesem Erkrankungszeitraum.</p>`;
  const temperatureRows = readings.map((r) => `<tr><td>${esc(day(r.measured_at))}</td><td>${esc(time(r.measured_at))}</td><td>${Number(r.value_celsius).toFixed(1)} °C</td><td>${esc(methodLabels[r.method] ?? "Andere")}</td></tr>`).join("");
  const medicationRows = administrations.map((a) => { const med = medById.get(a.medication_id); return `<tr><td>${esc(med?.name ?? "Medikament")}</td><td>${esc(a.recorded_amount == null ? "—" : `${a.recorded_amount} ${a.amount_unit ?? ""}`)}</td><td>${esc(day(a.administered_at))}</td><td>${esc(time(a.administered_at))}</td></tr>`; }).join("");
  const symptomRows = symptoms.map((row) => `<tr><td>${esc(row.symptom)}</td><td>${esc(row.severity ?? "—")}</td><td>${esc(dateTime(row.observed_at))}</td><td>${esc(row.note ?? "—")}</td></tr>`).join("");
  const noteRows = notes.map((row) => `<tr><td>${esc(row.title ?? "Notiz")}</td><td>${esc(dateTime(row.recorded_at))}</td><td>${esc(row.body)}</td></tr>`).join("");
  const birth = child.date_of_birth ? day(child.date_of_birth) : "Nicht angegeben";
  const avatar = CHILD_AVATAR_ASSETS[childAvatarFor(child)];
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gesundheitsbericht – ${esc(child.first_name)}</title><style>
    *{box-sizing:border-box}body{font:14px/1.45 Arial,sans-serif;color:#17212b;margin:0 auto;padding:28px;max-width:900px}header{display:flex;align-items:center;gap:14px;margin-bottom:12px}header img{width:58px;height:58px}h1{font-size:25px;margin:0 0 4px}h2{font-size:17px;margin:24px 0 8px}p{margin:4px 0}.meta{color:#475569}.summary{display:flex;gap:32px;flex-wrap:wrap;padding:14px 0;border-bottom:1px solid #cbd5e1}.chart{width:100%;height:auto;max-height:300px;overflow:visible}.chart polyline{stroke:#0f766e}.chart circle{fill:#0f766e} .legend{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:#334155}.key{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:5px;vertical-align:-2px}.teal{background:#0f766e}.red{background:#dc2626}.blue{background:#2563eb}.gray{background:#64748b}table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;border-bottom:1px solid #dbe2ea;padding:7px 8px}th{background:#f1f5f9;font-weight:700}.empty{padding:18px;background:#f8fafc;color:#475569}.foot{margin-top:24px;color:#64748b;font-size:10px}@media(max-width:600px){body{padding:16px}table{font-size:11px}th,td{padding:6px 4px}}@media print{body{padding:0;max-width:none}h2{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}.chart{max-height:250px}@page{size:A4;margin:14mm}}
    </style></head><body><header><img src="${esc(avatar)}" alt=""><div><h1>Gesundheitsbericht</h1><p class="meta">${esc(child.first_name)} ${esc(child.last_name ?? "")}</p></div></header><div class="summary"><p><b>Geburtsdatum</b><br>${esc(birth)}</p><p><b>Erkrankung</b><br>${esc(illness.title)}</p><p><b>Zeitraum</b><br>${esc(dateTime(illness.started_at))} – ${esc(illness.ended_at ? dateTime(illness.ended_at) : "laufend")}</p></div>${illness.notes ? `<h2>Erkrankungsnotiz</h2><p>${esc(illness.notes)}</p>` : ""}<h2>Symptome</h2>${symptoms.length ? `<table><thead><tr><th>Symptom</th><th>Stärke</th><th>Beobachtet</th><th>Notiz</th></tr></thead><tbody>${symptomRows}</tbody></table>` : `<p class="empty">Keine Symptome dokumentiert.</p>`}<h2>Fieberverlauf</h2>${chart}<div class="legend"><span><i class="key teal"></i>Temperaturkurve</span><span><i class="key red"></i>Paracetamol</span><span><i class="key blue"></i>Ibuprofen</span><span><i class="key gray"></i>Andere Medikamente</span></div><p class="meta">Gestrichelte senkrechte Linien markieren den Einnahmezeitpunkt auf derselben Zeitachse wie die Temperaturmessungen. Messpunkte zeigen Temperaturwerte.</p><h2>Temperaturmessungen</h2>${readings.length ? `<table><thead><tr><th>Datum</th><th>Uhrzeit</th><th>°C</th><th>Messmethode</th></tr></thead><tbody>${temperatureRows}</tbody></table>` : `<p class="empty">Keine Messungen dokumentiert.</p>`}<h2>Medikamentengaben</h2>${administrations.length ? `<table><thead><tr><th>Präparat</th><th>Menge</th><th>Datum</th><th>Uhrzeit</th></tr></thead><tbody>${medicationRows}</tbody></table>` : `<p class="empty">Keine Medikamentengaben dokumentiert.</p>`}<h2>Notizen</h2>${notes.length ? `<table><thead><tr><th>Titel</th><th>Erfasst</th><th>Notiz</th></tr></thead><tbody>${noteRows}</tbody></table>` : `<p class="empty">Keine Notizen dokumentiert.</p>`}<p class="foot">Erstellt am ${esc(dateTime(new Date().toISOString()))}. Dokumentation der erfassten Angaben.</p><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300));</script></body></html>`;
}
