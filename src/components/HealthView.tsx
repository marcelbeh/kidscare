import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, Thermometer, Activity, Pill, FileDown, Pencil, Trash2, ClipboardList, Monitor, ChevronRight } from "lucide-react";
import type { Tables } from "../integrations/supabase/database.types";
import { supabase } from "../lib/supabase";
import { buildHealthReportHtml } from "../lib/health-report";
import { MEDICATION_MINIMUM_INTERVAL_MS } from "../domain/medication-timer";
import { ChildAvatar, FamilyMascots } from "./FoxAvatar";
import { childAvatarFor } from "../domain/child-avatar";
import HealthReportView from "./HealthReportView";

type Child = Tables<"children">;
type Reading = Tables<"temperature_entries">;
type Illness = Tables<"illness_episodes">;
type Medication = Tables<"medications">;
type Administration = Tables<"medication_administrations">;
type Symptom = Tables<"symptom_entries">;
type CareNote = Tables<"care_notes">;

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
const symptomOptions = ["Fieber", "Husten", "Schnupfen", "Halsschmerzen", "Kopfschmerzen", "Bauchschmerzen", "Übelkeit", "Erbrechen", "Durchfall", "Ausschlag", "Schüttelfrost", "Müdigkeit", "Appetitlosigkeit", "Ohrenschmerzen"];

function SymptomChooser({ selected, onChange }: { selected: string[]; onChange: (items: string[]) => void }) {
  return <div className="symptom-choices" role="group" aria-label="Symptome auswählen">{symptomOptions.map((item) => <label key={item}><input type="checkbox" checked={selected.includes(item)} onChange={(event) => onChange(event.target.checked ? [...selected, item] : selected.filter((value) => value !== item))}/><span>{item}</span></label>)}</div>;
}

export default function HealthView({ child, children, onSelectChild, onBack, destination }: { child: Child; children: Child[]; onSelectChild: (child: Child) => void; onBack: () => void; destination: "fever" | "medications" | "reports" }) {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [illnesses, setIllnesses] = useState<Illness[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [administrations, setAdministrations] = useState<Administration[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [careNotes, setCareNotes] = useState<CareNote[]>([]);
  const [temperature, setTemperature] = useState("");
  const [method, setMethod] = useState<string>("ear");
  const [measuredAt, setMeasuredAt] = useState(localDateTime);
  const [illnessTitle, setIllnessTitle] = useState("");
  const [startedAt, setStartedAt] = useState(localDateTime);
  const [illnessNotes, setIllnessNotes] = useState("");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [customSymptoms, setCustomSymptoms] = useState("");
  const [symptomSeverity, setSymptomSeverity] = useState("moderate");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [medicationId, setMedicationId] = useState("");
  const [medicationChoice, setMedicationChoice] = useState("");
  const [administeredAt, setAdministeredAt] = useState(localDateTime);
  const [webReportIllnessId, setWebReportIllnessId] = useState<string | null>(null);

  useEffect(() => {
    if (destination !== "reports") setWebReportIllnessId(null);
  }, [destination]);

  useEffect(() => {
    const targetId = destination === "fever" ? "fever-section" : destination === "medications" ? "medications-section" : destination === "reports" ? "reports-section" : null;
    if (targetId) window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  }, [destination, child.id, loading]);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [readingResult, illnessResult, medicationResult, administrationResult, symptomsResult, notesResult] = await Promise.all([
      supabase.from("temperature_entries").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("measured_at", { ascending: false }),
      supabase.from("illness_episodes").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("started_at", { ascending: false }),
      supabase.from("medications").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("created_at"),
      supabase.from("medication_administrations").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("administered_at", { ascending: false }),
      supabase.from("symptom_entries").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("observed_at", { ascending: false }),
      supabase.from("care_notes").select("*").eq("child_id", child.id).eq("family_id", child.family_id).is("deleted_at", null).order("recorded_at", { ascending: false }),
    ]);
    if (readingResult.error || illnessResult.error || medicationResult.error || administrationResult.error || symptomsResult.error || notesResult.error) throw new Error("Gesundheitsdaten konnten nicht geladen werden.");
    setReadings(readingResult.data ?? []);
    setIllnesses(illnessResult.data ?? []);
    setMedications(medicationResult.data ?? []);
    setAdministrations(administrationResult.data ?? []);
    setSymptoms(symptomsResult.data ?? []);
    setCareNotes(notesResult.data ?? []);
  }, [child.id, child.family_id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void refresh().catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Laden fehlgeschlagen."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const activeIllness = illnesses.find((illness) => !illness.ended_at);
  const webReportIllness = destination === "reports" ? illnesses.find((illness) => illness.id === webReportIllnessId) ?? null : null;
  useEffect(() => {
    const activeSymptoms = activeIllness ? symptoms.filter((row) => row.illness_id === activeIllness.id).map((row) => row.symptom) : [];
    setSelectedSymptoms(activeSymptoms.filter((value) => symptomOptions.includes(value)));
    setCustomSymptoms(activeSymptoms.filter((value) => !symptomOptions.includes(value)).join("\n"));
  }, [activeIllness?.id, symptoms]);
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
  const parsedTemperature = Number(temperature);
  const displayedTemperature = temperature && Number.isFinite(parsedTemperature) ? parsedTemperature.toFixed(1) : "—";
  function exportIllness(illness: Illness) {
    const report = window.open("", "_blank");
    if (!report) { setError("Der PDF-Export wurde vom Browser blockiert. Bitte Pop-ups für LEMA erlauben."); return; }
    report.document.open();
    report.document.write(buildHealthReportHtml(child, illness, readings, medications, administrations, symptoms, careNotes));
    report.document.close();
  }

  async function saveReading(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const value = Number(temperature);
      if (!Number.isFinite(value) || value < 35 || value > 42) throw new Error("Bitte eine Temperatur zwischen 35 und 42 °C eingeben.");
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
      const { data: created, error: saveError } = await supabase.from("illness_episodes").insert({ family_id: child.family_id, child_id: child.id, title: illnessTitle.trim(), started_at: new Date(startedAt).toISOString(), notes: illnessNotes.trim() || null }).select().single();
      if (saveError) throw saveError;
      await persistSymptoms(created.id);
      setIllnessTitle(""); setIllnessNotes(""); await refresh();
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
      const latest = administrations.find((entry) => entry.medication_id === medication.id);
      if (latest && date.getTime() < new Date(latest.administered_at).getTime() - 5 * 60_000) throw new Error("Der Zeitpunkt liegt vor der letzten dokumentierten Einnahme dieses Medikaments.");
      if (latest && date.getTime() - new Date(latest.administered_at).getTime() < MEDICATION_MINIMUM_INTERVAL_MS) {
        const proceed = window.confirm("Der dokumentierte Abstand liegt unter dem festen Mindestabstand von 6 Stunden. Einnahme trotzdem dokumentieren?");
        if (!proceed) return;
      }
      const { error: saveError } = await supabase.from("medication_administrations").insert({ family_id: child.family_id, child_id: child.id, medication_id: medication.id, illness_id: activeIllness?.id ?? null, administered_at: date.toISOString() });
      if (saveError) throw saveError;
      await refresh();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Einnahme konnte nicht gespeichert werden."); }
    finally { setBusy(false); }
  }

  async function ensureMedication(name: typeof medicationNames[number]) {
    if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
    const existing = medications.find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (existing) { setMedicationId(existing.id); setMedicationChoice(existing.id); return; }
    const { data, error: createError } = await supabase.from("medications").insert({ family_id: child.family_id, child_id: child.id, name, active_ingredient: name }).select().single();
    if (createError) throw createError;
    setMedicationId(data.id); setMedicationChoice(data.id); await refresh();
  }

  async function handleMedicationChoice(value: string) {
    setMedicationChoice(value);
    if (!value) { setMedicationId(""); return; }
    if (!value.startsWith("new:")) { setMedicationId(value); return; }
    setMedicationId(""); setBusy(true); setError("");
    try { await ensureMedication(value.slice(4) as typeof medicationNames[number]); }
    catch (choiceError) { setMedicationChoice(""); setError(choiceError instanceof Error ? choiceError.message : "Medikament konnte nicht ausgewählt werden."); }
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

  async function persistSymptoms(illnessId: string) {
    if (!supabase) return;
    const existing = symptoms.filter((row) => row.illness_id === illnessId);
    const custom = customSymptoms.split(/[\n,;]/).map((value) => value.trim()).filter(Boolean);
    const chosen = [...new Set([...selectedSymptoms, ...custom])];
    if (chosen.some((value) => value.length > 120)) throw new Error("Ein Symptom darf höchstens 120 Zeichen haben.");
    const toAdd = chosen.filter((value) => !existing.some((row) => row.symptom.toLowerCase() === value.toLowerCase()));
    if (toAdd.length) {
      const { error: insertError } = await supabase.from("symptom_entries").insert(toAdd.map((symptom) => ({ family_id: child.family_id, child_id: child.id, illness_id: illnessId, symptom, severity: symptomSeverity, observed_at: new Date().toISOString() })));
      if (insertError) throw insertError;
    }
    const retained = existing.filter((row) => chosen.some((value) => value.toLowerCase() === row.symptom.toLowerCase()));
    if (retained.length) {
      const { error: updateError } = await supabase.from("symptom_entries").update({ severity: symptomSeverity }).in("id", retained.map((row) => row.id)).eq("child_id", child.id).eq("family_id", child.family_id).eq("illness_id", illnessId);
      if (updateError) throw updateError;
    }
    const toRemove = existing.filter((row) => !chosen.some((value) => value.toLowerCase() === row.symptom.toLowerCase()));
    if (toRemove.length) {
      const { error: removeError } = await supabase.from("symptom_entries").update({ deleted_at: new Date().toISOString() }).in("id", toRemove.map((row) => row.id)).eq("child_id", child.id).eq("family_id", child.family_id).eq("illness_id", illnessId);
      if (removeError) throw removeError;
    }
    setCustomSymptoms("");
  }

  async function saveSymptoms(illness: Illness) {
    setBusy(true); setError("");
    try { await persistSymptoms(illness.id); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Symptome konnten nicht gespeichert werden."); }
    finally { setBusy(false); }
  }

  async function saveCareNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
      const { error: saveError } = await supabase.from("care_notes").insert({ family_id: child.family_id, child_id: child.id, illness_id: activeIllness?.id ?? null, title: noteTitle.trim() || null, body: noteBody.trim() });
      if (saveError) throw saveError;
      setNoteTitle(""); setNoteBody(""); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Notiz konnte nicht gespeichert werden."); }
    finally { setBusy(false); }
  }

  async function editReading(row: Reading) {
    const value = window.prompt("Temperatur in °C", String(row.value_celsius)); if (value === null) return;
    const parsed = Number(value.replace(",", ".")); if (!Number.isFinite(parsed) || parsed < 35 || parsed > 42) { setError("Bitte 35–42 °C eingeben."); return; }
    const methodValue = window.prompt("Messmethode (ear, forehead, rectal, oral, armpit, other)", row.method); if (methodValue === null) return;
    if (!methods.some(([key]) => key === methodValue)) { setError("Bitte eine gültige Messmethode eingeben."); return; }
    const measuredAtValue = window.prompt("Zeitpunkt (ISO, z. B. 2026-12-06T18:30:00Z)", row.measured_at); if (measuredAtValue === null) return;
    if (Number.isNaN(new Date(measuredAtValue).getTime())) { setError("Bitte einen gültigen Zeitpunkt eingeben."); return; }
    const note = window.prompt("Notiz", row.note ?? ""); if (note === null) return;
    const { error: saveError } = await supabase!.from("temperature_entries").update({ value_celsius: parsed, method: methodValue, measured_at: new Date(measuredAtValue).toISOString(), note: note.trim() || null }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (saveError) setError(saveError.message); else await refresh();
  }
  async function deleteReading(row: Reading) {
    if (!window.confirm(`${Number(row.value_celsius).toFixed(1)} °C vom ${formatDate(row.measured_at)} löschen?`)) return;
    const { error: deleteError } = await supabase!.from("temperature_entries").update({ deleted_at: new Date().toISOString() }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (deleteError) setError(deleteError.message); else await refresh();
  }
  async function editAdministration(row: Administration) {
    const time = window.prompt("Einnahmezeitpunkt (ISO)", row.administered_at); if (time === null) return;
    if (Number.isNaN(new Date(time).getTime())) { setError("Bitte einen gültigen Einnahmezeitpunkt eingeben."); return; }
    const { error: saveError } = await supabase!.from("medication_administrations").update({ administered_at: new Date(time).toISOString() }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (saveError) setError(saveError.message); else await refresh();
  }
  async function deleteAdministration(row: Administration) {
    if (!window.confirm(`${medications.find((med) => med.id === row.medication_id)?.name ?? "Medikamentengabe"} vom ${formatDate(row.administered_at)} löschen?`)) return;
    const { error: deleteError } = await supabase!.from("medication_administrations").update({ deleted_at: new Date().toISOString() }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (deleteError) setError(deleteError.message); else await refresh();
  }
  async function editSymptom(row: Symptom) {
    const name = window.prompt("Symptom", row.symptom); if (name === null) return;
    const note = window.prompt("Zusatznotiz", row.note ?? ""); if (note === null) return;
    const severity = window.prompt("Stärke: mild, moderate oder severe", row.severity ?? "moderate"); if (severity === null) return;
    if (!name.trim()) { setError("Bitte ein Symptom eingeben."); return; }
    if (!["mild", "moderate", "severe"].includes(severity)) { setError("Stärke muss mild, moderate oder severe sein."); return; }
    let query = supabase!.from("symptom_entries").update({ symptom: name.trim(), note: note.trim() || null, severity }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    query = row.illness_id ? query.eq("illness_id", row.illness_id) : query.is("illness_id", null);
    const { error: saveError } = await query;
    if (saveError) setError(saveError.message); else await refresh();
  }
  async function deleteSymptom(row: Symptom) {
    if (!window.confirm(`Symptom „${row.symptom}“ löschen?`)) return;
    const q = supabase!.from("symptom_entries").update({ deleted_at: new Date().toISOString() }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    const { error: deleteError } = row.illness_id ? await q.eq("illness_id", row.illness_id) : await q.is("illness_id", null);
    if (deleteError) setError(deleteError.message); else await refresh();
  }
  async function editNote(row: CareNote) {
    const title = window.prompt("Notiztitel", row.title ?? ""); if (title === null) return;
    const body = window.prompt("Notiz", row.body); if (body === null) return;
    if (!body.trim()) { setError("Die Notiz darf nicht leer sein."); return; }
    const { error: saveError } = await supabase!.from("care_notes").update({ title: title.trim() || null, body: body.trim() }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (saveError) setError(saveError.message); else await refresh();
  }
  async function deleteNote(row: CareNote) {
    if (!window.confirm(`Notiz „${row.title ?? row.body.slice(0, 40)}“ löschen?`)) return;
    const { error: deleteError } = await supabase!.from("care_notes").update({ deleted_at: new Date().toISOString() }).eq("id", row.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (deleteError) setError(deleteError.message); else await refresh();
  }
  async function deleteIllness(illness: Illness) {
    if (!window.confirm(`Erkrankung „${illness.title}“ löschen? Verknüpfte Messungen, Symptome, Medikamentengaben und Notizen bleiben erhalten und werden von dieser Erkrankung gelöst.`)) return;
    setBusy(true); setError("");
    try {
      if (!supabase) throw new Error("Supabase ist nicht verfügbar.");
      const filters = { child_id: child.id, family_id: child.family_id, illness_id: illness.id };
      const detach = await Promise.all([
        supabase.from("temperature_entries").update({ illness_id: null }).match(filters).is("deleted_at", null),
        supabase.from("symptom_entries").update({ illness_id: null }).match(filters).is("deleted_at", null),
        supabase.from("medication_administrations").update({ illness_id: null }).match(filters).is("deleted_at", null),
        supabase.from("care_notes").update({ illness_id: null }).match(filters).is("deleted_at", null),
      ]);
      const failed = detach.find((result) => result.error);
      if (failed?.error) throw failed.error;
      const { error: deleteError } = await supabase.from("illness_episodes").update({ deleted_at: new Date().toISOString() }).eq("id", illness.id).eq("child_id", child.id).eq("family_id", child.family_id);
      if (deleteError) throw deleteError;
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Erkrankung konnte nicht gelöscht werden."); }
    finally { setBusy(false); }
  }
  async function editIllness(illness: Illness) {
    const title = window.prompt("Bezeichnung der Erkrankung", illness.title); if (title === null) return;
    const notes = window.prompt("Erkrankungsnotiz", illness.notes ?? ""); if (notes === null) return;
    const started = window.prompt("Beginn (ISO)", illness.started_at); if (started === null) return;
    const ended = illness.ended_at === null ? null : window.prompt("Ende (ISO)", illness.ended_at);
    if (!title.trim()) { setError("Bitte eine Bezeichnung eingeben."); return; }
    if (ended === null && illness.ended_at !== null) return;
    const startedDate = new Date(started), endedDate = ended ? new Date(ended) : null;
    if (Number.isNaN(startedDate.getTime()) || (endedDate && (Number.isNaN(endedDate.getTime()) || endedDate < startedDate))) { setError("Bitte gültige Erkrankungszeiträume eingeben."); return; }
    const { error: saveError } = await supabase!.from("illness_episodes").update({ title: title.trim(), notes: notes.trim() || null, started_at: startedDate.toISOString(), ended_at: endedDate?.toISOString() ?? null }).eq("id", illness.id).eq("child_id", child.id).eq("family_id", child.family_id);
    if (saveError) setError(saveError.message); else await refresh();
  }

  return <>
    <section className="welcome health-welcome">
      <button className="back-button" onClick={onBack} type="button"><ArrowLeft size={16} /> Kinderprofile</button>
      <p className="eyebrow">{webReportIllness ? "KRANKHEITSBERICHT" : destination === "fever" ? "FIEBER & VERLAUF" : destination === "medications" ? "MEDIKAMENTE" : "BERICHTE"}</p><h1>{webReportIllness?.title ?? `${child.first_name} ${child.last_name ?? ""}`}</h1>
      <div className="health-child-switcher" role="group" aria-label="Kind auswählen">{children.map((item) => <button key={item.id} type="button" className={item.id === child.id ? "active" : ""} onClick={() => onSelectChild(item)} aria-pressed={item.id === child.id}><ChildAvatar tone={childAvatarFor(item)}/>{item.first_name}</button>)}</div>
    </section>
    {error && <p className="auth-message" role="alert">{error}</p>}
    {loading ? <section className="children-card"><p className="intro">Gesundheitsdaten werden geladen …</p></section> : webReportIllness ? <HealthReportView child={child} illness={webReportIllness} readings={readings} medications={medications} administrations={administrations} symptoms={symptoms} notes={careNotes} onBack={() => setWebReportIllnessId(null)} onDownload={() => exportIllness(webReportIllness)} /> : <>
      {destination === "fever" && <section className="children-card health-card" id="illness-section">
        <div className="section-heading"><div><p className="eyebrow">ERKRANKUNG</p><h2>{activeIllness ? activeIllness.title : "Keine aktive Erkrankung"}</h2></div><span className="action-icon"><Activity size={19} /></span></div>
        {activeIllness ? <div className="illness-active"><span>Seit {formatDate(activeIllness.started_at)}</span><button type="button" className="secondary-button" onClick={() => exportIllness(activeIllness)}><FileDown size={16} /> PDF exportieren</button><button type="button" className="secondary-button" onClick={() => void editIllness(activeIllness)}><Pencil size={14}/> Bearbeiten</button><button type="button" className="secondary-button" disabled={busy} onClick={() => void endIllness(activeIllness)}>Erkrankung beenden</button><button type="button" className="danger-button" disabled={busy} onClick={() => void deleteIllness(activeIllness)}><Trash2 size={14}/> Löschen</button></div> : <form className="family-form health-form" onSubmit={startIllness}>
          <label htmlFor="illness-title">Bezeichnung</label><input id="illness-title" value={illnessTitle} onChange={(event) => setIllnessTitle(event.target.value)} maxLength={120} placeholder="z. B. Erkältung" required />
          <label htmlFor="illness-start">Beginn</label><input id="illness-start" type="datetime-local" value={startedAt} onChange={(event) => setStartedAt(event.target.value)} required />
          <label htmlFor="illness-notes">Optionale Notiz</label><textarea id="illness-notes" value={illnessNotes} onChange={(event) => setIllnessNotes(event.target.value)} maxLength={10000} placeholder="Beobachtungen zur Erkrankung" />
          <SymptomChooser selected={selectedSymptoms} onChange={setSelectedSymptoms} />
          <label htmlFor="custom-symptoms-new">Eigene Symptome (durch Komma oder Zeilenumbruch getrennt)</label><textarea id="custom-symptoms-new" value={customSymptoms} onChange={(event) => setCustomSymptoms(event.target.value)} placeholder="Eigenes Symptom ergänzen" />
          <button className="primary-button" disabled={busy}><Plus size={16} /> Erkrankung starten</button>
        </form>}
        {activeIllness && <div className="symptom-entry-panel" id="symptoms-section"><div className="section-heading"><div><p className="eyebrow">SYMPTOME</p><h2>Bei dieser Erkrankung</h2></div><span className="action-icon"><ClipboardList size={18}/></span></div><SymptomChooser selected={selectedSymptoms} onChange={setSelectedSymptoms} /><label htmlFor="custom-symptoms">Eigene Symptome (Komma oder Zeilenumbruch)</label><textarea id="custom-symptoms" value={customSymptoms} onChange={(event) => setCustomSymptoms(event.target.value)} placeholder="z. B. ungewöhnliche Unruhe"/><label htmlFor="symptom-severity">Stärke</label><select id="symptom-severity" value={symptomSeverity} onChange={(event) => setSymptomSeverity(event.target.value)}><option value="mild">Leicht</option><option value="moderate">Mittel</option><option value="severe">Stark</option></select><button type="button" className="primary-button" disabled={busy} onClick={() => void saveSymptoms(activeIllness)}>Symptome speichern</button><div className="measurement-list">{symptoms.filter((row) => row.illness_id === activeIllness.id).map((row) => <article className="measurement-row" key={row.id}><div><strong>{row.symptom}</strong><small>{row.severity ?? "Stärke nicht angegeben"} · {formatDate(row.observed_at)}{row.note ? ` · ${row.note}` : ""}</small></div><div className="row-actions"><button type="button" aria-label="Symptom bearbeiten" onClick={() => void editSymptom(row)}><Pencil size={14}/></button><button type="button" className="danger-action" aria-label="Symptom löschen" onClick={() => void deleteSymptom(row)}><Trash2 size={14}/></button></div></article>)}</div></div>}
        {!activeIllness && <div className="symptom-entry-panel" id="symptoms-section"><p className="eyebrow">SYMPTOME</p><strong>Lege zuerst eine Erkrankung an.</strong><p className="intro">Danach kannst du Symptome für diesen Verlauf auswählen und dokumentieren.</p></div>}
        {illnesses.filter((item) => item.ended_at).map((item) => <div className="illness-active past-illness" key={item.id}><span>{item.title} · {formatDate(item.started_at)} bis {formatDate(item.ended_at!)}</span><button type="button" className="secondary-button" onClick={() => exportIllness(item)}><FileDown size={16} /> PDF</button><button type="button" className="secondary-button" onClick={() => void editIllness(item)}><Pencil size={14}/></button><button type="button" className="danger-button" onClick={() => void deleteIllness(item)}><Trash2 size={14}/></button></div>)}
      </section>}
      {destination === "fever" && <section className="children-card health-card" id="fever-section">
        <div className="section-heading"><div><p className="eyebrow">TEMPERATUR</p><h2>Messwerte</h2></div><span className="action-icon"><Thermometer size={19} /></span></div>
        <div className="temperature-stats"><div><small>Letzter Messwert</small><strong>{readings[0] ? `${Number(readings[0].value_celsius).toFixed(1)} °C` : "—"}</strong><small>{readings[0] ? formatDate(readings[0].measured_at) : "Noch kein Eintrag"}</small></div><div><small>Höchster Messwert</small><strong>{highest ? `${Number(highest.value_celsius).toFixed(1)} °C` : "—"}</strong><small>{highest ? formatDate(highest.measured_at) : "Noch kein Eintrag"}</small></div></div>
        {chartReadings.length > 0 && <div className="temperature-chart"><div className="chart-head"><p className="eyebrow">TEMPERATURVERLAUF</p><div className="chart-filters"><button type="button" className={chartRange === "12" ? "selected" : ""} onClick={() => setChartRange("12")}>12</button><button type="button" className={chartRange === "24" ? "selected" : ""} onClick={() => setChartRange("24")}>24</button></div></div><div className="chart-scroll"><svg viewBox="0 0 100 100" role="img" aria-label="Temperaturverlauf mit Temperaturwerten, Uhrzeiten und Medikamenteneinnahmen"><defs><linearGradient id="feverFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#FF786E" stopOpacity=".34"/><stop offset="100%" stopColor="#FF786E" stopOpacity=".015"/></linearGradient></defs><line x1="5" y1="14" x2="95" y2="14"/><line x1="5" y1="48" x2="95" y2="48"/><line x1="5" y1="82" x2="95" y2="82"/><polygon className="chart-area" points={`5,82 ${chartPoints} 95,82`}/><polyline points={chartPoints}/>{chartReadings.map((row, index) => { const { x, y } = chartCoordinates[index]; const tickEvery = Math.max(1, Math.ceil(chartReadings.length / 5)); const showTime = index % tickEvery === 0 || index === chartReadings.length - 1; return <g key={row.id}><circle cx={x} cy={y} r="1.8"><title>{Number(row.value_celsius).toFixed(1)} °C · {formatDate(row.measured_at)}</title></circle><text className="chart-value" x={x} y={Math.max(9, y - 4)} textAnchor="middle">{Number(row.value_celsius).toFixed(1)}°</text>{showTime && <text className="chart-time" x={x} y="96" textAnchor="middle">{formatTime(row.measured_at)}</text>}</g>; })}{administrations.slice(0, 12).map((entry) => { const index = chartReadings.findIndex((reading) => new Date(reading.measured_at).getTime() >= new Date(entry.administered_at).getTime()); const x = index < 0 ? (new Date(entry.administered_at) < new Date(chartReadings[0].measured_at) ? 5 : 95) : chartCoordinates[index].x; return <g key={entry.id}><line className="medication-mark" x1={x} x2={x} y1="14" y2="82"/><text className="medication-mark-label" x={x} y="11" textAnchor="middle">{medications.find((med) => med.id === entry.medication_id)?.name === "Ibuprofen" ? "Ibu" : "Para"}</text></g>; })}</svg></div><p className="chart-caption">Messwerte in °C · Medikamentengaben als farbige Marker</p></div>}
        <form className="family-form health-form" onSubmit={saveReading}>
          <p className="eyebrow">MESSWERT ERFASSEN</p><label htmlFor="temperature-value">Temperatur (°C)</label>
          <output className="temperature-current" htmlFor="temperature-value" aria-live="polite">{displayedTemperature}<span>°C</span></output>
          <input id="temperature-value" className="temperature-number" type="number" inputMode="decimal" min="35" max="42" step="0.1" value={temperature} onChange={(event) => setTemperature(event.target.value)} placeholder="z. B. 38,2" required />
          <div className="temperature-slider-wrap"><label htmlFor="temperature-slider">Oder Temperatur auswählen</label><input id="temperature-slider" className="temperature-slider" type="range" min="35" max="42" step="0.1" value={Number.isFinite(parsedTemperature) ? Math.min(42, Math.max(35, parsedTemperature)) : 35} aria-valuetext={temperature ? `${displayedTemperature} Grad Celsius` : "Noch kein Wert ausgewählt"} onChange={(event) => setTemperature(Number(event.target.value).toFixed(1))}/><div className="temperature-slider-scale"><span>35,0 °C</span><span>42,0 °C</span></div></div>
          <label htmlFor="temperature-method">Messmethode</label><select id="temperature-method" value={method} onChange={(event) => setMethod(event.target.value)}>{methods.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <label htmlFor="temperature-date">Datum und Uhrzeit</label><input id="temperature-date" type="datetime-local" value={measuredAt} onChange={(event) => setMeasuredAt(event.target.value)} required />
          <button className="primary-button" disabled={busy}><Plus size={16} /> Messwert speichern</button>
        </form>
        <div className="measurement-list"><p className="eyebrow">CHRONOLOGIE</p>{readings.length ? readings.map((row) => <article className="measurement-row" key={row.id}><div><strong>{Number(row.value_celsius).toFixed(1)} °C</strong><small>{formatDate(row.measured_at)}</small></div><span>{methods.find(([key]) => key === row.method)?.[1] ?? "Andere"}</span><div className="row-actions"><button type="button" aria-label="Messung bearbeiten" onClick={() => void editReading(row)}><Pencil size={14}/></button><button type="button" className="danger-action" aria-label="Messung löschen" onClick={() => void deleteReading(row)}><Trash2 size={14}/></button></div></article>) : <p className="intro">Noch keine Messwerte erfasst.</p>}</div>
      </section>}
      {destination === "medications" && <section className="children-card health-card medication-card" id="medications-section">
        <div className="section-heading"><div><p className="eyebrow">MEDIKAMENTE</p><h2>Einnahmen dokumentieren</h2></div><span className="action-icon"><Pill size={19} /></span></div>
        <p className="medication-safety">Keine Dosierungsempfehlung. Einnahmeabstände und Höchstmengen bitte nach ärztlicher Vorgabe oder Packungsbeilage beachten.</p>
        <form className="family-form health-form" onSubmit={saveAdministration}>
          <label htmlFor="medication-name">Medikament</label><select id="medication-name" value={medicationChoice} onChange={(event) => void handleMedicationChoice(event.target.value)} required><option value="">Auswählen …</option>{medicationNames.map((name) => { const med = medications.find((item) => item.name.toLowerCase() === name.toLowerCase()); return <option key={name} value={med?.id ?? `new:${name}`} disabled={busy}>{name}</option>; })}</select>
          <label htmlFor="medication-time">Einnahmezeitpunkt</label><input id="medication-time" type="datetime-local" value={administeredAt} onChange={(event) => setAdministeredAt(event.target.value)} required />
          <button className="primary-button" disabled={busy || medications.length === 0}><Plus size={16} /> Einnahme speichern</button>
        </form>
        <div className="measurement-list"><p className="eyebrow">EINNAHMECHRONOLOGIE</p>{administrations.length ? administrations.map((entry) => <article className="measurement-row" key={entry.id}><div><strong>{medications.find((med) => med.id === entry.medication_id)?.name ?? "Medikament"}</strong><small>{formatDate(entry.administered_at)}</small></div><div className="row-actions"><button type="button" aria-label="Einnahme bearbeiten" onClick={() => void editAdministration(entry)}><Pencil size={14}/></button><button type="button" className="danger-action" aria-label="Gabe löschen" onClick={() => void deleteAdministration(entry)}><Trash2 size={14}/></button></div></article>) : <p className="intro">Noch keine Einnahmen erfasst.</p>}</div>
      </section>}
      {destination === "fever" && <section className="children-card health-card" id="notes-section">
        <div className="section-heading"><div><p className="eyebrow">NOTIZEN & SYMPTOME</p><h2>Verlauf dokumentieren</h2></div><span className="action-icon"><ClipboardList size={19}/></span></div>
        <form className="family-form health-form" onSubmit={saveCareNote}><label htmlFor="note-title">Titel (optional)</label><input id="note-title" value={noteTitle} onChange={(event) => setNoteTitle(event.target.value)} maxLength={120} placeholder="z. B. Schlaf"/><label htmlFor="note-body">Notiz</label><textarea id="note-body" value={noteBody} onChange={(event) => setNoteBody(event.target.value)} maxLength={10000} required placeholder="Beobachtungen und Verlauf"/><button className="primary-button" disabled={busy}><Plus size={16}/> Notiz speichern</button></form>
        <div className="measurement-list"><p className="eyebrow">SYMPTOMVERLAUF</p>{symptoms.length ? symptoms.map((row) => <article className="measurement-row" key={row.id}><div><strong>{row.symptom}</strong><small>{row.severity ?? ""} · {formatDate(row.observed_at)}{row.note ? ` · ${row.note}` : ""}</small></div><div className="row-actions"><button type="button" aria-label="Symptom bearbeiten" onClick={() => void editSymptom(row)}><Pencil size={14}/></button><button type="button" className="danger-action" aria-label="Symptom löschen" onClick={() => void deleteSymptom(row)}><Trash2 size={14}/></button></div></article>) : <p className="intro">Noch keine Symptome dokumentiert.</p>}</div>
        <div className="measurement-list"><p className="eyebrow">NOTIZEN</p>{careNotes.length ? careNotes.map((row) => <article className="measurement-row note-row" key={row.id}><div><strong>{row.title ?? "Notiz"}</strong><small>{formatDate(row.recorded_at)} · {row.body}</small></div><div className="row-actions"><button type="button" aria-label="Notiz bearbeiten" onClick={() => void editNote(row)}><Pencil size={14}/></button><button type="button" className="danger-action" aria-label="Notiz löschen" onClick={() => void deleteNote(row)}><Trash2 size={14}/></button></div></article>) : <p className="intro">Noch keine Notizen.</p>}</div>
      </section>}
      {destination === "reports" && <>
        <section className="children-card report-hub" id="reports-section">
          <FamilyMascots className="report-hub-mascots"/>
          <p className="eyebrow">ALLE ERKRANKUNGSDATEN</p><h2>Krankheitsbericht</h2>
          <p className="intro">Messwerte, Temperaturverlauf, Symptome, Medikamente und Notizen. In der App ansehen oder als PDF herunterladen.</p>
        </section>
        {illnesses.length ? illnesses.map((illness) => <article className="children-card report-entry" key={illness.id}>
          <div className="report-entry-heading"><div><p className="eyebrow">{illness.ended_at ? "ABGESCHLOSSEN" : "AKTUELL"}</p><h3>{illness.title}</h3><small>{formatDate(illness.started_at)}{illness.ended_at ? ` – ${formatDate(illness.ended_at)}` : " · läuft"}</small></div><span className="action-icon"><FileDown size={18}/></span></div>
          <button type="button" className="primary-button report-action" onClick={() => setWebReportIllnessId(illness.id)}><Monitor size={18}/> Bericht in der App anzeigen<ChevronRight size={17}/></button>
          <button type="button" className="secondary-button report-action" onClick={() => exportIllness(illness)}><FileDown size={18}/> PDF herunterladen<ChevronRight size={17}/></button>
        </article>) : <section className="children-card report-empty-card"><p className="intro">Erstelle zuerst im Bereich „Fieber“ einen Krankheitsverlauf.</p></section>}
      </>}
    </>}
    <p className="bottom-note">Deine Einträge. Deine Familie. Deine Kontrolle.</p>
  </>;
}
