import { ArrowLeft, Download, FileText } from "lucide-react";
import { useMemo } from "react";
import type { Tables } from "../integrations/supabase/database.types";
import { getHealthReportData } from "../lib/health-report";
import { ChildAvatar } from "./FoxAvatar";
import { childAvatarFor } from "../domain/child-avatar";

type Child = Tables<"children">;
type Reading = Tables<"temperature_entries">;
type Illness = Tables<"illness_episodes">;
type Medication = Tables<"medications">;
type Administration = Tables<"medication_administrations">;
type Symptom = Tables<"symptom_entries">;
type CareNote = Tables<"care_notes">;

const methods: Record<string, string> = { ear: "Ohr", forehead: "Stirn", rectal: "Rektal", oral: "Oral", armpit: "Achsel", other: "Andere" };
const dateTime = (value: string) => new Date(value).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
const time = (value: string) => new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

export default function HealthReportView({ child, illness, readings, medications, administrations, symptoms, notes, onBack, onDownload }: {
  child: Child;
  illness: Illness;
  readings: Reading[];
  medications: Medication[];
  administrations: Administration[];
  symptoms: Symptom[];
  notes: CareNote[];
  onBack: () => void;
  onDownload: () => void;
}) {
  const report = useMemo(() => getHealthReportData(child, illness, readings, medications, administrations, symptoms, notes), [child, illness, readings, medications, administrations, symptoms, notes]);
  const medicationById = new Map(report.medications.map((medication) => [medication.id, medication]));
  const temps = report.readings.map((row) => Number(row.value_celsius));
  const min = Math.min(35, ...temps), max = Math.max(40, ...temps);
  const x = (index: number) => report.readings.length < 2 ? 190 : 48 + index * 264 / (report.readings.length - 1);
  const y = (value: number) => 144 - ((value - min) / (max - min || 1)) * 92;
  const points = report.readings.map((row, index) => `${x(index)},${y(Number(row.value_celsius))}`).join(" ");
  const range = Math.max(1, report.end - report.start);
  const markerX = (value: string) => 48 + Math.max(0, Math.min(1, (new Date(value).getTime() - report.start) / range)) * 264;

  return <>
    <section className="children-card report-hero">
      <button type="button" className="back-button" onClick={onBack}><ArrowLeft size={17}/> Zurück zu Berichten</button>
      <div className="report-title-row"><ChildAvatar className="report-child-avatar" tone={childAvatarFor(child)}/><div><p className="eyebrow">KRANKHEITSBERICHT</p><h2>{illness.title}</h2><p className="report-subtitle">{child.first_name} {child.last_name ?? ""} · {dateTime(illness.started_at)}{illness.ended_at ? ` – ${dateTime(illness.ended_at)}` : " · läuft"}</p></div></div>
      <button type="button" className="primary-button report-download" onClick={onDownload}><Download size={18}/> PDF herunterladen</button>
    </section>

    {illness.notes && <section className="children-card report-section"><div className="report-section-heading"><FileText size={18}/><h3>Notiz zur Erkrankung</h3></div><p>{illness.notes}</p></section>}

    <section className="children-card report-section">
      <div className="report-section-heading"><span className="report-section-icon">°C</span><h3>Temperaturverlauf</h3></div>
      {report.readings.length ? <div className="report-chart-scroll"><svg className="report-chart" viewBox="0 0 360 190" role="img" aria-label="Temperaturdiagramm dieses Krankheitsverlaufs">
        {[0, 1, 2, 3].map((step) => { const value = min + (max - min) * step / 3; const yy = 144 - step * 30; return <g key={step}><line x1="42" x2="328" y1={yy} y2={yy}/><text x="4" y={yy + 4}>{value.toFixed(1)}°</text></g>; })}
        {report.administrations.map((entry) => { const med = medicationById.get(entry.medication_id); const color = med?.name.toLowerCase().includes("ibu") ? "#9B8DE4" : "#F5A05A"; return <g key={entry.id}><line className="report-med-marker" x1={markerX(entry.administered_at)} x2={markerX(entry.administered_at)} y1="28" y2="146" stroke={color}/><circle cx={markerX(entry.administered_at)} cy="23" r="3" fill={color}/></g>; })}
        {report.readings.length > 1 && <polyline className="report-chart-line" points={points}/>}
        {report.readings.map((row, index) => <g key={row.id}><circle className="report-chart-point" cx={x(index)} cy={y(Number(row.value_celsius))} r="4"/><text className="report-chart-value" x={x(index)} y={y(Number(row.value_celsius)) - 9} textAnchor="middle">{Number(row.value_celsius).toFixed(1)}°</text><text className="report-chart-time" x={x(index)} y="176" textAnchor="middle">{time(row.measured_at)}</text></g>)}
      </svg></div> : <p className="report-empty">Für diesen Krankheitsverlauf liegen keine Messwerte vor.</p>}
      <p className="chart-caption">Messungen und Medikamentengaben aus dem Krankheitszeitraum</p>
    </section>

    <section className="children-card report-section">
      <div className="report-section-heading"><span className="report-section-icon">°C</span><h3>Messwerte <span>{report.readings.length}</span></h3></div>
      {report.readings.length ? <div className="report-list">{report.readings.map((row) => <article className="report-row" key={row.id}><strong>{Number(row.value_celsius).toFixed(1)} °C</strong><span>{methods[row.method] ?? "Andere"}</span><small>{dateTime(row.measured_at)}</small></article>)}</div> : <p className="report-empty">Keine Messungen dokumentiert.</p>}
    </section>

    <section className="children-card report-section">
      <div className="report-section-heading"><span className="report-section-icon">♡</span><h3>Symptome <span>{report.symptoms.length}</span></h3></div>
      {report.symptoms.length ? <div className="report-list">{report.symptoms.map((row) => <article className="report-row report-row-stack" key={row.id}><div><strong>{row.symptom}</strong><span>{row.severity ?? "Stärke nicht angegeben"}</span></div><small>{dateTime(row.observed_at)}</small>{row.note && <p>{row.note}</p>}</article>)}</div> : <p className="report-empty">Keine Symptome dokumentiert.</p>}
    </section>

    <section className="children-card report-section">
      <div className="report-section-heading"><span className="report-section-icon">✳</span><h3>Medikamente <span>{report.administrations.length}</span></h3></div>
      {report.administrations.length ? <div className="report-list">{report.administrations.map((row) => <article className="report-row" key={row.id}><strong>{medicationById.get(row.medication_id)?.name ?? "Medikament"}</strong><span>{row.recorded_amount == null ? "" : `${row.recorded_amount} ${row.amount_unit ?? ""}`}</span><small>{dateTime(row.administered_at)}</small></article>)}</div> : <p className="report-empty">Keine Medikamentengaben dokumentiert.</p>}
    </section>

    <section className="children-card report-section">
      <div className="report-section-heading"><FileText size={18}/><h3>Notizen <span>{report.notes.length}</span></h3></div>
      {report.notes.length ? <div className="report-list">{report.notes.map((row) => <article className="report-row report-row-stack" key={row.id}><div><strong>{row.title ?? "Notiz"}</strong><small>{dateTime(row.recorded_at)}</small></div><p>{row.body}</p></article>)}</div> : <p className="report-empty">Keine Notizen dokumentiert.</p>}
    </section>
  </>;
}
