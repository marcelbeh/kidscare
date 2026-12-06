import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, Thermometer, Activity, Pill, FileDown } from "lucide-react";
import type { Tables } from "../integrations/supabase/database.types";
import { supabase } from "../lib/supabase";
import { buildHealthReportHtml } from "../lib/health-report";

type Child = Tables<"children">;
type Reading = Tables<"temperature_entries">;
type Illness = Tables<"illness_episodes">;
type Medication = Tables<"medications">;
type Administration = Tables<"medication_administrations">;

const methods = [
  ["ear", "Ohr"], ["forehead", "Stirn"], ["rectal", "Rektal"],
  ["oral", "Oral"], ["armpit", "Achsel"], ["other", "Andere"],
] as const;
const localDateTime = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};
const formatDate = (value: string) => new Date(value).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
const formatTime = (value: string) => new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const medicationNames = ["Paracetamol", "Ibuprofen"] as const;

export default function HealthView({ child, onBack, destination }: { child: Child; onBack: () => void; destination: "home" | "children" | "fever" | "medications" | "reports" }) {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [illnesses, setIllnesses] = useState<Illness[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [administrations, setAdministrations] = useState<Administration[]>([]);
  const [temperature, setTemperature] = useState("");
  const [method, setMethod] = useState<string>("ear");
  const [measuredAt, setMeasuredAt] = useState(localDateTime);
  const [illnessTitle, setIllnessTitle] = useState("");
  const [startedAt, setStartedAt] = useState(localDateTime);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [medicationId, setMedicationId] = useState("");
  const [amount, setAmount] = useState("");
  const [amountUnit, setAmountUnit] = useState("ml");
  const [administeredAt, setAdministeredAt] = useState(localDateTime);
  const [minimumHours, setMinimumHours] = useState(() => {
    const stored = Number(localStorage.getItem(`health-minimum-hours-${child.id}`));
    return Number.isFinite(stored) && stored >= 1 && stored <= 24 ? stored : 6;
  });
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const targetId = destination === "fever" ? "fever-section" : destination === "medications" ? "medications-section" : destination === "reports" ? "reports-section" : null;
    if (targetId) window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
    else if (destination === "home") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [destination, child.id, loading]);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [readingResult, illnessResult, medicationResult, administrationResult] = await Promise.all([
      supabase.from("temperature_entries").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("measured_at", { ascending: false }),
      supabase.from("illness_episodes").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("started_at", { ascending: false }),
      supabase.from("medications").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("created_at"),
      supabase.from("medication_administrations").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("administered_at", { ascending: false }),
    ]);
    if (readingResult.error || illnessResult.error || medicationResult.error || administrationResult.error) throw new Error("Gesundheitsdaten konnten nicht geladen werden.");
    setReadings(readingResult.data ?? []);
    setIllnesses(illnessResult.data ?? []);
    setMedications(medicationResult.data ?? []);
    setAdministrations(administrationResult.data ?? []);
  }, [child.id, child.family_id]);

  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { localStorage.setItem(`health-minimum-hours-${child.id}`, String(minimumHours)); }, [child.id, minimumHours]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void refresh().catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Laden fehlgeschlagen."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const activeIllness = illnesses.find((illness) => !illness.ended_at);
  const highest = useMemo(() => readings.reduce<Reading | null>((max, row) => !max || row.value_celsius > max.value_celsius ? row : max, null), [readings]);
  const [chartRange, setChartRange] = useState<"12" | "24">("12");
  const chartReadings = readings.slice(0, Number(chartRange)).slice().reverse();
  const chartCoordinates = chartReadings.map((row, index) => {
    const min = Math.min(35, ...chartReadings.map((entry) => entry.value_celsius));
    const max = Math.max(40, ...chartReadings.map((entry) => entry.value_celsius));
    const x = chartReadings.length < 2 ? 50 : 8 + index * 84 / (chartReadings.length - 1);
    return { x, y: 82 - ((row.value_celsius - min) / (max - min || 1)) * 58 };
  });
  const chartPoints = chartCoordinates.map(({ x, y }) => `${x},${y}`).join(" ");
  const latestByMedication = medicationNames.map((name) => {
    const med = medications.find((item) => item.name.toLowerCase() === name.toLowerCase() || item.active_ingredient?.toLowerCase() === name.toLowerCase());
    const latest = administrations.find((entry) => entry.medication_id === med?.id);
    const remaining = latest ? Math.max(0, new Date(latest.administered_at).getTime() + minimumHours * 3_600_000 - now) : 0;
    return { name, med, latest, remaining };
  });
  const countdown = (remaining: number) => remaining <= 0 ? "Mindestabstand erreicht" : `${Math.floor(remaining / 3_600_000)} Std. ${Math.floor((remaining % 3_600_000) / 60_000)} Min.`;

  function exportIllness(illness: Illness) {
    const report = window.open("", "_blank");
    if (!report) { setError("Der PDF-Export wurde vom Browser blockiert. Bitte Pop-ups für KidsCare erlauben."); return; }
    report.document.open();
    report.document.write(buildHealthReportHtml(child, illness, readings, medications, administrations));
    report.document.close();
  }

  async function saveReading(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const value = Number(temperature);
      if (!Number.isFinite(value) || value < 25 || value > 45) throw new Error("Bitte eine Temperatur zwischen 25 und 45 °C eingeben.");
      if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
      const { error: saveError } = await supabase.from("temperature_entries").insert({ family_id: child.family_id, child_id: child.id, illness_id: activeIllness?.id ?? null, value_celsius: value, method, measured_at: new Date(measuredAt).toISOString() });
      if (saveError) throw saveError;
      setTemperature(""); await refresh();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Messwert konnte nicht gespeichert werden."); }
    finally { setBusy(false); }
  }

  async function startIllness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
      const { error: saveError } = await supabase.from("illness_episodes").insert({ family_id: child.family_id, child_id: child.id, title: illnessTitle.trim(), started_at: new Date(startedAt).toISOString() });
      if (saveError) throw saveError;
      setIllnessTitle(""); await refresh();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Erkrankung konnte nicht gestartet werden."); }
    finally { setBusy(false); }
  }

  async function saveAdministration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
      const medication = medications.find((item) => item.id === medicationId);
      if (!medication) throw new Error("Bitte ein Medikament auswählen.");
      const date = new Date(administeredAt);
      if (Number.isNaN(date.getTime())) throw new Error("Bitte einen gültigen Einnahmezeitpunkt eingeben.");
      if (date.getTime() > Date.now() + 5 * 60_000) throw new Error("Der Einnahmezeitpunkt liegt in der Zukunft. Bitte prüfen.");
      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10000) throw new Error("Bitte eine plausible Menge größer als 0 eingeben.");
      const latest = administrations.find((entry) => entry.medication_id === medication.id);
      if (latest && date.getTime() < new Date(latest.administered_at).getTime() - 5 * 60_000) throw new Error("Der Zeitpunkt liegt vor der letzten dokumentierten Einnahme dieses Medikaments.");
      if (latest && date.getTime() - new Date(latest.administered_at).getTime() < minimumHours * 3_600_000) {
        const proceed = window.confirm(`Der dokumentierte Abstand liegt unter dem eingestellten Countdown-Mindestabstand von ${minimumHours} Stunden. Bitte ärztliche Vorgabe oder Packungsbeilage beachten. Einnahme trotzdem dokumentieren?`);
        if (!proceed) return;
      }
      const { error: saveError } = await supabase.from("medication_administrations").insert({ family_id: child.family_id, child_id: child.id, medication_id: medication.id, illness_id: activeIllness?.id ?? null, administered_at: date.toISOString(), recorded_amount: parsedAmount, amount_unit: amountUnit });
      if (saveError) throw saveError;
      setAmount(""); await refresh();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Einnahme konnte nicht gespeichert werden."); }
    finally { setBusy(false); }
  }

  async function ensureMedication(name: typeof medicationNames[number]) {
    if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
    const existing = medications.find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (existing) { setMedicationId(existing.id); return; }
    const { data, error: createError } = await supabase.from("medications").insert({ family_id: child.family_id, child_id: child.id, name, active_ingredient: name }).select().single();
    if (createError) throw createError;
    setMedicationId(data.id); await refresh();
  }

  async function endIllness(illness: Illness) {
    setBusy(true); setError("");
    try {
      if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
      const { error: saveError } = await supabase.from("illness_episodes").update({ ended_at: new Date().toISOString() }).eq("id", illness.id).eq("family_id", child.family_id);
      if (saveError) throw saveError;
      await refresh();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Erkrankung konnte nicht beendet werden."); }
    finally { setBusy(false); }
  }

  return <>
    <section className="welcome health-welcome">
      <button className="back-button" onClick={onBack} type="button"><ArrowLeft size={16} /> Kinderprofile</button>
      <p className="eyebrow">GESUNDHEITSANSICHT</p><h1>{child.first_name} {child.last_name ?? ""}</h1>
      <p className="intro">Erkrankungen und Temperaturmessungen</p>
    </section>
    {error && <p className="auth-message" role="alert">{error}</p>}
    {loading ? <section className="children-card"><p className="intro">Gesundheitsdaten werden geladen …</p></section> : <>
      <section className="children-card health-card" id="reports-section">
        <div className="section-heading"><div><p className="eyebrow">ERKRANKUNG</p><h2>{activeIllness ? activeIllness.title : "Keine aktive Erkrankung"}</h2></div><span className="action-icon"><Activity size={19} /></span></div>
        {activeIllness ? <div className="illness-active"><span>Seit {formatDate(activeIllness.started_at)}</span><button type="button" className="secondary-button" onClick={() => exportIllness(activeIllness)}><FileDown size={16} /> PDF exportieren</button><button type="button" className="secondary-button" disabled={busy} onClick={() => void endIllness(activeIllness)}>Erkrankung beenden</button></div> : <form className="family-form health-form" onSubmit={startIllness}>
          <label htmlFor="illness-title">Bezeichnung</label><input id="illness-title" value={illnessTitle} onChange={(event) => setIllnessTitle(event.target.value)} maxLength={120} placeholder="z. B. Erkältung" required />
          <label htmlFor="illness-start">Beginn</label><input id="illness-start" type="datetime-local" value={startedAt} onChange={(event) => setStartedAt(event.target.value)} required />
          <button className="primary-button" disabled={busy}><Plus size={16} /> Erkrankung starten</button>
        </form>}
        {illnesses.filter((item) => item.ended_at).slice(0, 3).map((item) => <div className="illness-active past-illness" key={item.id}><span>{item.title} · {formatDate(item.started_at)} bis {formatDate(item.ended_at!)}</span><button type="button" className="secondary-button" onClick={() => exportIllness(item)}><FileDown size={16} /> PDF exportieren</button></div>)}
      </section>
      <section className="children-card health-card" id="fever-section">
        <div className="section-heading"><div><p className="eyebrow">TEMPERATUR</p><h2>Messwerte</h2></div><span className="action-icon"><Thermometer size={19} /></span></div>
        <div className="temperature-stats"><div><small>Letzter Messwert</small><strong>{readings[0] ? `${Number(readings[0].value_celsius).toFixed(1)} °C` : "—"}</strong><small>{readings[0] ? formatDate(readings[0].measured_at) : "Noch kein Eintrag"}</small></div><div><small>Höchster Messwert</small><strong>{highest ? `${Number(highest.value_celsius).toFixed(1)} °C` : "—"}</strong><small>{highest ? formatDate(highest.measured_at) : "Noch kein Eintrag"}</small></div></div>
        {chartReadings.length > 0 && <div className="temperature-chart"><div className="chart-head"><p className="eyebrow">TEMPERATURVERLAUF</p><div className="chart-filters"><button type="button" className={chartRange === "12" ? "selected" : ""} onClick={() => setChartRange("12")}>12</button><button type="button" className={chartRange === "24" ? "selected" : ""} onClick={() => setChartRange("24")}>24</button></div></div><div className="chart-scroll"><svg viewBox="0 0 100 100" role="img" aria-label="Temperaturverlauf mit Temperaturwerten, Uhrzeiten und Medikamenteneinnahmen"><defs><linearGradient id="feverFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#FF817D" stopOpacity=".3"/><stop offset="100%" stopColor="#FF817D" stopOpacity=".015"/></linearGradient></defs><line x1="5" y1="14" x2="95" y2="14"/><line x1="5" y1="48" x2="95" y2="48"/><line x1="5" y1="82" x2="95" y2="82"/><polygon className="chart-area" points={`5,82 ${chartPoints} 95,82`}/><polyline points={chartPoints}/>{chartReadings.map((row, index) => { const { x, y } = chartCoordinates[index]; const tickEvery = Math.max(1, Math.ceil(chartReadings.length / 5)); const showTime = index % tickEvery === 0 || index === chartReadings.length - 1; return <g key={row.id}><circle cx={x} cy={y} r="1.8"><title>{Number(row.value_celsius).toFixed(1)} °C · {formatDate(row.measured_at)}</title></circle><text className="chart-value" x={x} y={Math.max(9, y - 4)} textAnchor="middle">{Number(row.value_celsius).toFixed(1)}°</text>{showTime && <text className="chart-time" x={x} y="96" textAnchor="middle">{formatTime(row.measured_at)}</text>}</g>; })}{administrations.slice(0, 12).map((entry) => { const index = chartReadings.findIndex((reading) => new Date(reading.measured_at).getTime() >= new Date(entry.administered_at).getTime()); const x = index < 0 ? (new Date(entry.administered_at) < new Date(chartReadings[0].measured_at) ? 5 : 95) : chartCoordinates[index].x; return <g key={entry.id}><line className="medication-mark" x1={x} x2={x} y1="14" y2="82"/><text className="medication-mark-label" x={x} y="11" textAnchor="middle">{medications.find((med) => med.id === entry.medication_id)?.name === "Ibuprofen" ? "Ibu" : "Para"}</text></g>; })}</svg></div><p className="chart-caption">Messwerte in °C · Medikamentengaben als farbige Marker</p></div>}
        <form className="family-form health-form" onSubmit={saveReading}>
          <p className="eyebrow">MESSWERT ERFASSEN</p><label htmlFor="temperature-value">Temperatur (°C)</label><input id="temperature-value" type="number" min="25" max="45" step="0.1" value={temperature} onChange={(event) => setTemperature(event.target.value)} placeholder="z. B. 38,2" required />
          <label htmlFor="temperature-method">Messmethode</label><select id="temperature-method" value={method} onChange={(event) => setMethod(event.target.value)}>{methods.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <label htmlFor="temperature-date">Datum und Uhrzeit</label><input id="temperature-date" type="datetime-local" value={measuredAt} onChange={(event) => setMeasuredAt(event.target.value)} required />
          <button className="primary-button" disabled={busy}><Plus size={16} /> Messwert speichern</button>
        </form>
        <div className="measurement-list"><p className="eyebrow">CHRONOLOGIE</p>{readings.length ? readings.map((row) => <article className="measurement-row" key={row.id}><div><strong>{Number(row.value_celsius).toFixed(1)} °C</strong><small>{formatDate(row.measured_at)}</small></div><span>{methods.find(([key]) => key === row.method)?.[1] ?? "Andere"}</span></article>) : <p className="intro">Noch keine Messwerte erfasst.</p>}</div>
      </section>
      <section className="children-card health-card medication-card" id="medications-section">
        <div className="section-heading"><div><p className="eyebrow">MEDIKAMENTE</p><h2>Einnahmen dokumentieren</h2></div><span className="action-icon"><Pill size={19} /></span></div>
        <p className="medication-safety">Keine Dosierungsempfehlung. Einnahmeabstände und Höchstmengen bitte nach ärztlicher Vorgabe oder Packungsbeilage beachten.</p>
        <label className="interval-setting" htmlFor="minimum-hours">Mindestabstand für Countdown (Stunden)<input id="minimum-hours" type="number" min="1" max="24" step="1" value={minimumHours} onChange={(event) => setMinimumHours(Math.min(24, Math.max(1, Number(event.target.value) || 1)))} /></label>
        <div className="medication-countdowns">{latestByMedication.map(({ name, latest, remaining }) => <div key={name}><strong>{name}</strong><b>{countdown(remaining)}</b><small>{latest ? `Zuletzt: ${formatDate(latest.administered_at)}` : "Noch keine Einnahme dokumentiert"}</small></div>)}</div>
        <form className="family-form health-form" onSubmit={saveAdministration}>
          <label htmlFor="medication-name">Medikament</label><select id="medication-name" value={medicationId} onChange={(event) => { setMedicationId(event.target.value); }} required><option value="">Auswählen …</option>{medicationNames.map((name) => { const med = medications.find((item) => item.name.toLowerCase() === name.toLowerCase()); return <option key={name} value={med?.id ?? ""} disabled={!med}>{name}{med ? "" : " (zuerst hinzufügen)"}</option>; })}</select>
          <div className="medication-create">{medicationNames.map((name) => <button key={name} type="button" className="secondary-button" disabled={busy || medications.some((med) => med.name.toLowerCase() === name.toLowerCase())} onClick={() => void ensureMedication(name).catch((e: unknown) => setError(e instanceof Error ? e.message : "Medikament konnte nicht angelegt werden."))}>+ {name}</button>)}</div>
          <label htmlFor="medication-amount">Menge</label><div className="amount-fields"><input id="medication-amount" type="number" min="0.001" max="10000" step="any" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Menge" required /><select aria-label="Einheit" value={amountUnit} onChange={(event) => setAmountUnit(event.target.value)}><option>ml</option><option>mg</option><option>Tablette(n)</option><option>Zäpfchen</option><option>sonstige</option></select></div>
          <label htmlFor="medication-time">Einnahmezeitpunkt</label><input id="medication-time" type="datetime-local" value={administeredAt} onChange={(event) => setAdministeredAt(event.target.value)} required />
          <button className="primary-button" disabled={busy || medications.length === 0}><Plus size={16} /> Einnahme speichern</button>
        </form>
        <div className="measurement-list"><p className="eyebrow">EINNAHMECHRONOLOGIE</p>{administrations.length ? administrations.map((entry) => <article className="measurement-row" key={entry.id}><div><strong>{medications.find((med) => med.id === entry.medication_id)?.name ?? "Medikament"} · {entry.recorded_amount ?? "—"} {entry.amount_unit ?? ""}</strong><small>{formatDate(entry.administered_at)}</small></div></article>) : <p className="intro">Noch keine Einnahmen erfasst.</p>}</div>
      </section>
    </>}
    <p className="bottom-note">Deine Einträge. Deine Familie. Deine Kontrolle.</p>
  </>;
}
