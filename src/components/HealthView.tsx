import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, Thermometer, Activity } from "lucide-react";
import type { Tables } from "../integrations/supabase/database.types";
import { supabase } from "../lib/supabase";

type Child = Tables<"children">;
type Reading = Tables<"temperature_entries">;
type Illness = Tables<"illness_episodes">;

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

export default function HealthView({ child, onBack }: { child: Child; onBack: () => void }) {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [illnesses, setIllnesses] = useState<Illness[]>([]);
  const [temperature, setTemperature] = useState("");
  const [method, setMethod] = useState<string>("ear");
  const [measuredAt, setMeasuredAt] = useState(localDateTime);
  const [illnessTitle, setIllnessTitle] = useState("");
  const [startedAt, setStartedAt] = useState(localDateTime);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [readingResult, illnessResult] = await Promise.all([
      supabase.from("temperature_entries").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("measured_at", { ascending: false }),
      supabase.from("illness_episodes").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("started_at", { ascending: false }),
    ]);
    if (readingResult.error || illnessResult.error) throw new Error("Gesundheitsdaten konnten nicht geladen werden.");
    setReadings(readingResult.data ?? []);
    setIllnesses(illnessResult.data ?? []);
  }, [child.id, child.family_id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void refresh().catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Laden fehlgeschlagen."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const activeIllness = illnesses.find((illness) => !illness.ended_at);
  const highest = useMemo(() => readings.reduce<Reading | null>((max, row) => !max || row.value_celsius > max.value_celsius ? row : max, null), [readings]);
  const chartReadings = readings.slice(0, 12).slice().reverse();
  const chartPoints = chartReadings.map((row, index) => {
    const min = Math.min(35, ...chartReadings.map((entry) => entry.value_celsius));
    const max = Math.max(40, ...chartReadings.map((entry) => entry.value_celsius));
    const x = chartReadings.length < 2 ? 50 : 8 + index * 84 / (chartReadings.length - 1);
    return `${x},${90 - ((row.value_celsius - min) / (max - min || 1)) * 76}`;
  }).join(" ");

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
      <section className="children-card health-card">
        <div className="section-heading"><div><p className="eyebrow">ERKRANKUNG</p><h2>{activeIllness ? activeIllness.title : "Keine aktive Erkrankung"}</h2></div><span className="action-icon"><Activity size={19} /></span></div>
        {activeIllness ? <div className="illness-active"><span>Seit {formatDate(activeIllness.started_at)}</span><button type="button" className="secondary-button" disabled={busy} onClick={() => void endIllness(activeIllness)}>Erkrankung beenden</button></div> : <form className="family-form health-form" onSubmit={startIllness}>
          <label htmlFor="illness-title">Bezeichnung</label><input id="illness-title" value={illnessTitle} onChange={(event) => setIllnessTitle(event.target.value)} maxLength={120} placeholder="z. B. Erkältung" required />
          <label htmlFor="illness-start">Beginn</label><input id="illness-start" type="datetime-local" value={startedAt} onChange={(event) => setStartedAt(event.target.value)} required />
          <button className="primary-button" disabled={busy}><Plus size={16} /> Erkrankung starten</button>
        </form>}
        {illnesses.filter((item) => item.ended_at).slice(0, 3).map((item) => <p className="past-illness" key={item.id}>{item.title} · {formatDate(item.started_at)} bis {formatDate(item.ended_at!)}</p>)}
      </section>
      <section className="children-card health-card">
        <div className="section-heading"><div><p className="eyebrow">TEMPERATUR</p><h2>Messwerte</h2></div><span className="action-icon"><Thermometer size={19} /></span></div>
        <div className="temperature-stats"><div><small>Letzter Messwert</small><strong>{readings[0] ? `${Number(readings[0].value_celsius).toFixed(1)} °C` : "—"}</strong><small>{readings[0] ? formatDate(readings[0].measured_at) : "Noch kein Eintrag"}</small></div><div><small>Höchster Messwert</small><strong>{highest ? `${Number(highest.value_celsius).toFixed(1)} °C` : "—"}</strong><small>{highest ? formatDate(highest.measured_at) : "Noch kein Eintrag"}</small></div></div>
        {chartReadings.length > 0 && <div className="temperature-chart"><p className="eyebrow">VERLAUF · LETZTE {chartReadings.length}</p><svg viewBox="0 0 100 100" role="img" aria-label="Temperaturverlauf in Grad Celsius"><line x1="5" y1="14" x2="95" y2="14"/><line x1="5" y1="90" x2="95" y2="90"/><polyline points={chartPoints}/>{chartReadings.map((row, index) => { const xy = chartPoints.split(" ")[index]?.split(",") ?? ["0", "0"]; return <circle key={row.id} cx={xy[0]} cy={xy[1]} r="1.7"><title>{Number(row.value_celsius).toFixed(1)} °C · {formatDate(row.measured_at)}</title></circle>; })}</svg></div>}
        <form className="family-form health-form" onSubmit={saveReading}>
          <p className="eyebrow">MESSWERT ERFASSEN</p><label htmlFor="temperature-value">Temperatur (°C)</label><input id="temperature-value" type="number" min="25" max="45" step="0.1" value={temperature} onChange={(event) => setTemperature(event.target.value)} placeholder="z. B. 38,2" required />
          <label htmlFor="temperature-method">Messmethode</label><select id="temperature-method" value={method} onChange={(event) => setMethod(event.target.value)}>{methods.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <label htmlFor="temperature-date">Datum und Uhrzeit</label><input id="temperature-date" type="datetime-local" value={measuredAt} onChange={(event) => setMeasuredAt(event.target.value)} required />
          <button className="primary-button" disabled={busy}><Plus size={16} /> Messwert speichern</button>
        </form>
        <div className="measurement-list"><p className="eyebrow">CHRONOLOGIE</p>{readings.length ? readings.map((row) => <article className="measurement-row" key={row.id}><div><strong>{Number(row.value_celsius).toFixed(1)} °C</strong><small>{formatDate(row.measured_at)}</small></div><span>{methods.find(([key]) => key === row.method)?.[1] ?? "Andere"}</span></article>) : <p className="intro">Noch keine Messwerte erfasst.</p>}</div>
      </section>
    </>}
    <p className="bottom-note">Deine Einträge. Deine Familie. Deine Kontrolle.</p>
  </>;
}
