import { useEffect, useState, type FormEvent } from "react";
import { LogOut, Plus, Users, UserRound, RefreshCw, House, Thermometer, Pill, FileText, ClipboardList } from "lucide-react";
import type { Tables } from "../integrations/supabase/database.types";
import { createFamily, listMyFamilies, type FamilySummary } from "../lib/family-repository";
import { createChild, getSyncStatusForCurrentUser, listChildren, syncPendingChildren } from "../lib/child-repository";
import type { SyncStatusSummary } from "../domain/sync-status";
import { supabase } from "../lib/supabase";
import { formatTimerCountdown, getMedicationTimer } from "../domain/medication-timer";
import HealthView from "./HealthView";

type ChildRecord = Tables<"children">;
type Destination = "home" | "children" | "fever" | "medications" | "reports" | "symptoms";
type DashboardReading = { value_celsius: number; measured_at: string };
type DashboardAdministration = { medication_id: string; administered_at: string; recorded_amount: number | null; amount_unit: string | null };
type DashboardMedication = { id: string; name: string; active_ingredient: string | null };
type DashboardIllness = { title: string; started_at: string };
type ChildSnapshot = { reading: DashboardReading | null; administrations: DashboardAdministration[]; medications: DashboardMedication[]; medicationNames: Record<string, string>; illness: DashboardIllness | null };
const dashboardDate = (value: string) => new Date(value).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
const dashboardMedications = ["Paracetamol", "Ibuprofen"] as const;

const navigation: { id: Destination; label: string; Icon: typeof House }[] = [
  { id: "home", label: "Zuhause", Icon: House },
  { id: "children", label: "Kinder", Icon: Users },
  { id: "fever", label: "Fieber", Icon: Thermometer },
  { id: "medications", label: "Medikamente", Icon: Pill },
  { id: "reports", label: "Berichte", Icon: FileText },
];

export default function FamilySetup() {
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState("");
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [familyName, setFamilyName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [loading, setLoading] = useState(true);
  const [childrenLoading, setChildrenLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [syncStatus, setSyncStatus] = useState<SyncStatusSummary>({ pending: 0, failed: 0, conflicts: 0 });
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [selectedChild, setSelectedChild] = useState<ChildRecord | null>(null);
  const [activeDestination, setActiveDestination] = useState<Destination>("home");
  const [healthByChild, setHealthByChild] = useState<Record<string, ChildSnapshot>>({});
  const [dashboardNow, setDashboardNow] = useState(Date.now());

  function navigate(destination: Destination) {
    setError("");
    setActiveDestination(destination);
    if (destination === "home") {
      setSelectedChild(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (destination === "children") {
      setSelectedChild(null);
      window.setTimeout(() => document.getElementById("children-section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
      return;
    }
    if (!selectedChild) {
      if (children.length) setSelectedChild(children[0]);
      else {
        setActiveDestination("children");
        setError("Lege zuerst ein Kinderprofil an, um Fieber, Medikamente und Berichte zu nutzen.");
        window.setTimeout(() => document.getElementById("children-section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
      }
    }
  }

  async function refreshFamilies() {
    setLoading(true);
    setError("");
    try {
      const result = await listMyFamilies();
      setFamilies(result);
      setSelectedFamilyId((current) =>
        current && result.some((family) => family.id === current)
          ? current
          : result[0]?.id ?? "",
      );
    } catch {
      setError("Die Familienübersicht konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshFamilies();
  }, []);

  useEffect(() => {
    if (!selectedFamilyId) {
      setChildren([]);
      return;
    }
    let active = true;
    setChildrenLoading(true);
    void listChildren(selectedFamilyId)
      .then((result) => {
        if (active) setChildren(result);
      })
      .catch(() => {
        if (active) setError("Kinderprofile konnten nicht geladen werden.");
      })
      .finally(() => {
        if (active) setChildrenLoading(false);
      });
    return () => { active = false; };
  }, [selectedFamilyId]);

  useEffect(() => {
    const timer = window.setInterval(() => setDashboardNow(Date.now()), 1_000);
    const refresh = () => setDashboardNow(Date.now());
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  useEffect(() => {
    if (!selectedFamilyId || children.length === 0 || !supabase) { setHealthByChild({}); return; }
    let active = true;
    const ids = children.map((child) => child.id);
    void Promise.all([
      supabase.from("temperature_entries").select("child_id,value_celsius,measured_at").eq("family_id", selectedFamilyId).in("child_id", ids).is("deleted_at", null).order("measured_at", { ascending: false }),
      supabase.from("medication_administrations").select("child_id,medication_id,administered_at,recorded_amount,amount_unit").eq("family_id", selectedFamilyId).in("child_id", ids).is("deleted_at", null).order("administered_at", { ascending: false }),
      supabase.from("medications").select("id,name,active_ingredient,child_id").eq("family_id", selectedFamilyId).in("child_id", ids).is("deleted_at", null),
      supabase.from("illness_episodes").select("child_id,title,started_at").eq("family_id", selectedFamilyId).in("child_id", ids).is("deleted_at", null).is("ended_at", null),
    ]).then(([readings, administrations, meds, illnesses]) => {
      if (!active) return;
      if (readings.error || administrations.error || meds.error || illnesses.error) { setError("Die Gesundheitsübersicht konnte nicht geladen werden."); return; }
      const byId: Record<string, ChildSnapshot> = {};
      children.forEach((child) => {
        const reading = readings.data?.find((row) => row.child_id === child.id);
        const childMedications = (meds.data?.filter((row) => row.child_id === child.id) ?? []).map(({ id, name, active_ingredient }) => ({ id, name, active_ingredient }));
        const names = Object.fromEntries(childMedications.map((med) => [med.id, med.name]));
        byId[child.id] = {
          reading: reading ? { value_celsius: reading.value_celsius, measured_at: reading.measured_at } : null,
          administrations: (administrations.data?.filter((row) => row.child_id === child.id) ?? []).map(({ medication_id, administered_at, recorded_amount, amount_unit }) => ({ medication_id, administered_at, recorded_amount, amount_unit })),
          medications: childMedications,
          medicationNames: names,
          illness: (() => { const row = illnesses.data?.find((entry) => entry.child_id === child.id); return row ? { title: row.title, started_at: row.started_at } : null; })(),
        };
      });
      setHealthByChild(byId);
    }).catch(() => { if (active) setError("Die Gesundheitsübersicht konnte nicht geladen werden."); });
    return () => { active = false; };
  }, [selectedFamilyId, children]);

  useEffect(() => {
    let active = true;
    const refreshStatus = async () => {
      const status = await getSyncStatusForCurrentUser();
      if (active) setSyncStatus(status);
    };
    const syncAndRefresh = async () => {
      await syncPendingChildren();
      await refreshStatus();
    };
    const onOnline = () => {
      setOnline(true);
      void syncAndRefresh();
    };
    const onOffline = () => {
      setOnline(false);
      void refreshStatus();
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    void syncAndRefresh();
    return () => {
      active = false;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  async function handleRetrySync() {
    if (!online) return;
    await syncPendingChildren();
    setSyncStatus(await getSyncStatusForCurrentUser());
  }

  async function handleCreateFamily(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const id = await createFamily(familyName);
      setFamilyName("");
      await refreshFamilies();
      setSelectedFamilyId(id);
    } catch (creationError) {
      setError(creationError instanceof Error ? creationError.message : "Die Familie konnte nicht angelegt werden. Bitte später erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateChild(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFamilyId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await createChild({
        family_id: selectedFamilyId,
        first_name: firstName,
        last_name: lastName || null,
        date_of_birth: dateOfBirth || null,
      });
      setFirstName("");
      setLastName("");
      setDateOfBirth("");
      setChildren((current) => [...current, result.child].sort((a, b) => a.first_name.localeCompare(b.first_name)));
      setNotice(result.synced
        ? "Profil gespeichert."
        : result.syncStatus === "conflict"
          ? "Profil lokal gespeichert. Die Synchronisierung ist in Konflikt geraten und braucht eine Prüfung."
          : result.syncStatus === "failed"
            ? "Profil lokal gespeichert. Die Synchronisierung ist fehlgeschlagen und kann erneut versucht werden."
            : "Profil lokal gespeichert. Synchronisierung steht noch aus.");
      setSyncStatus(await getSyncStatusForCurrentUser());
    } catch {
      setError("Das Kinderprofil konnte nicht gespeichert werden. Bitte Eingaben prüfen und erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await supabase?.auth.signOut();
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="FEVERLY Startseite">
          <span className="brand-mark"><span className="brand-heart">♥</span></span>
          <span>FEVERLY</span>
        </a>
        <button className="signout-button" onClick={handleSignOut}>
          <LogOut size={15} /> Abmelden
        </button>
      </header>

      {selectedChild ? (
        <HealthView child={selectedChild} onBack={() => { setSelectedChild(null); setActiveDestination("children"); }} destination={activeDestination} />
      ) : <section className="welcome">
        <p className="eyebrow">GUTEN ABEND</p>
        <h1>Alles im Blick.</h1>
        <p className="intro">Eure Familienübersicht für heute.</p>
      </section>}

      {!online && !selectedChild && <p className="sync-note" role="status">Keine Internetverbindung. Gespeicherte Kinderprofile bleiben auf diesem Gerät verfügbar.</p>}

      {selectedChild ? null : loading ? (
        <section className="children-card"><p className="intro">Familien werden geladen …</p></section>
      ) : families.length === 0 ? (
        <section className="children-card" id="children-section">
          <div className="empty-state">
            <div className="empty-icon"><Users size={23} /></div>
            <strong>Noch kein Familienbereich</strong>
            <span>Erstelle einen Familienbereich, damit eure Einträge später sicher zusammengeführt werden können.</span>
          </div>
          <form className="family-form" onSubmit={handleCreateFamily}>
            <label htmlFor="family-name">Name des Familienbereichs</label>
            <input id="family-name" value={familyName} onChange={(event) => setFamilyName(event.target.value)} placeholder="z. B. Unsere Familie" maxLength={120} required />
            <button className="primary-button" type="submit" disabled={busy}>
              <Plus size={17} /> {busy ? "Wird angelegt …" : "Familie anlegen"}
            </button>
          </form>
        </section>
      ) : (
        <section className="children-card" id="children-section">
          <div className="section-heading">
            <div><p className="eyebrow">DEINE FAMILIE</p><h2>Familienbereich</h2></div>
            <span className="privacy-pill"><Users size={13} /> {families.length} {families.length === 1 ? "Familie" : "Familien"}</span>
          </div>
          {families.length > 1 && (
            <div className="family-switcher">
              {families.map((family) => (
                <button key={family.id} className={family.id === selectedFamilyId ? "family-chip active" : "family-chip"} onClick={() => setSelectedFamilyId(family.id)} type="button">
                  {family.name}
                </button>
              ))}
            </div>
          )}
          <div className="section-heading child-heading">
            <div><p className="eyebrow">KINDERPROFILE</p><h2>{children.length} {children.length === 1 ? "Profil" : "Profile"}</h2></div>
            <span className="action-icon"><UserRound size={18} /></span>
          </div>
          {childrenLoading ? <p className="intro">Profile werden geladen …</p> : children.length === 0 ? (
            <div className="empty-state compact-empty">
              <div className="empty-icon"><UserRound size={22} /></div>
              <strong>Noch keine Kinderprofile</strong>
              <span>Lege das erste Profil an. Weitere Gesundheitsdaten kannst du später ergänzen.</span>
            </div>
          ) : (
            <div className="family-list">
              {children.map((child) => (
                <button className="family-row family-row-button" key={child.id} type="button" onClick={() => { setActiveDestination("children"); setSelectedChild(child); }} aria-label={`Gesundheitsansicht für ${child.first_name} öffnen`}>
                  <span className="action-icon"><UserRound size={19} /></span>
                  <span className="dashboard-child-copy"><strong>{child.first_name} {child.last_name ?? ""}</strong><small>{child.date_of_birth ? new Date(child.date_of_birth + "T12:00:00").toLocaleDateString("de-DE") : "Geburtsdatum nicht hinterlegt"}</small><small>{healthByChild[child.id]?.illness ? `Aktuell: ${healthByChild[child.id].illness!.title}` : "Keine aktive Erkrankung"} · {healthByChild[child.id]?.reading ? `${Number(healthByChild[child.id]!.reading!.value_celsius).toFixed(1)} °C · ${dashboardDate(healthByChild[child.id]!.reading!.measured_at)}` : "Noch keine Temperaturmessung"}</small></span>
                  <span className="action-arrow" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          )}
          {children.length > 0 && <div className="dashboard-overview">
            <div className="section-heading"><div><p className="eyebrow">HEUTE</p><h2>Gesundheit im Blick</h2></div><span className="status-dot" /></div>
            <p className="dashboard-hint">Letzte Messwerte, aktive Erkrankungen, dokumentierte Gaben und laufende Timer pro Kind.</p>
            <div className="dashboard-actions"><button type="button" onClick={() => navigate("fever")}><Thermometer size={17}/><span>Messen</span></button><button type="button" onClick={() => navigate("medications")}><Pill size={17}/><span>Medikamente</span></button><button type="button" onClick={() => navigate("symptoms")}><ClipboardList size={17}/><span>Symptome</span></button><button type="button" onClick={() => navigate("reports")}><FileText size={17}/><span>Berichte</span></button></div>
            <div className="dashboard-timers">
              {children.map((child) => {
                const snapshot = healthByChild[child.id];
                return <section className="child-timer-group" key={child.id} aria-label={`Medikamenten-Timer für ${child.first_name}`}>
                  <h3>{child.first_name} · Mindestabstand-Timer</h3>
                  <div className="dashboard-timer-grid">
                    {dashboardMedications.map((name) => {
                      const medication = snapshot?.medications.find((item) => item.name.toLowerCase() === name.toLowerCase() || item.active_ingredient?.toLowerCase() === name.toLowerCase());
                      const latest = medication ? snapshot?.administrations.find((entry) => entry.medication_id === medication.id) : undefined;
                      const rawMinimum = medication ? Number(localStorage.getItem(`health-minimum-hours-${child.id}-${medication.id}`)) : Number.NaN;
                      const minimumHours = Number.isFinite(rawMinimum) && rawMinimum >= 1 && rawMinimum <= 24 ? rawMinimum : null;
                      const timer = getMedicationTimer(latest?.administered_at ?? null, minimumHours, dashboardNow);
                      const statusLabel = timer.status === "waiting" ? "Läuft" : timer.status === "ready" ? "Mindestabstand erreicht" : timer.status === "not-configured" ? "Mindestabstand einstellen" : "Keine Gabe erfasst";
                      return <article className={`dashboard-timer-card timer-${timer.status}`} key={`${child.id}-${name}`}>
                        <div className="dashboard-timer-head"><h4>{name}</h4><span className="timer-status"><i aria-hidden="true" />{statusLabel}</span></div>
                        <p className="timer-child-label">{child.first_name}</p>
                        <strong className="timer-countdown" aria-label={timer.status === "not-configured" ? "Mindestabstand nicht eingestellt" : timer.status === "not-recorded" ? "Noch keine Einnahme dokumentiert" : `${formatTimerCountdown(timer.remainingMs)} verbleibend`}>{timer.status === "waiting" || timer.status === "ready" ? formatTimerCountdown(timer.remainingMs) : "—:—:—"}</strong>
                        <div className="timer-progress" role="progressbar" aria-label={`Fortschritt Mindestabstand ${name} für ${child.first_name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(timer.progress * 100)}><span style={{ width: `${timer.progress * 100}%` }} /></div>
                        <dl className="timer-details">
                          <div><dt>Letzte Einnahme</dt><dd>{timer.lastTakenAt ? dashboardDate(timer.lastTakenAt) : "Noch nicht dokumentiert"}</dd></div>
                          <div><dt>Eingestellter Mindestabstand</dt><dd>{minimumHours === null ? "Nicht eingestellt" : `${minimumHours} ${minimumHours === 1 ? "Stunde" : "Stunden"}`}</dd></div>
                          <div><dt>Frühester Zeitpunkt</dt><dd>{timer.earliestAt !== null ? dashboardDate(new Date(timer.earliestAt).toISOString()) : "Nicht verfügbar"}</dd></div>
                        </dl>
                      </article>;
                    })}
                  </div>
                </section>;
              })}
              <p className="dashboard-timer-note">Der Timer zeigt nur den eingestellten Mindestabstand. Er enthält keine Dosierungs- oder Einnahmeempfehlung.</p>
            </div>
          </div>}
          <form className="family-form child-form" onSubmit={handleCreateChild}>
            <p className="eyebrow">KIND HINZUFÜGEN</p>
            <label htmlFor="child-first-name">Vorname</label>
            <input id="child-first-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={80} required />
            <label htmlFor="child-last-name">Nachname (optional)</label>
            <input id="child-last-name" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={80} />
            <label htmlFor="child-dob">Geburtsdatum (optional)</label>
            <input id="child-dob" type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} />
            <button className="primary-button" type="submit" disabled={busy || !selectedFamilyId}>
              <Plus size={17} /> {busy ? "Wird gespeichert …" : "Kinderprofil anlegen"}
            </button>
          </form>
          {notice && <p className="success-message" role="status">{notice}</p>}
          {syncStatus.pending > 0 && <p className="sync-note" role="status"><RefreshCw size={13} /> {syncStatus.pending} {syncStatus.pending === 1 ? "Eintrag wartet" : "Einträge warten"} auf Synchronisierung.</p>}
          {syncStatus.failed > 0 && <div className="sync-warning" role="status">
            <span>{syncStatus.failed} {syncStatus.failed === 1 ? "Eintrag konnte" : "Einträge konnten"} nicht synchronisiert werden. Die Daten bleiben lokal gespeichert.</span>
            <button type="button" className="text-button" onClick={() => void handleRetrySync()} disabled={!online}>Erneut versuchen</button>
          </div>}
          {syncStatus.conflicts > 0 && <p className="sync-warning" role="status">{syncStatus.conflicts} Änderung {syncStatus.conflicts === 1 ? "braucht" : "brauchen"} eine Prüfung. Es wurde nichts überschrieben.</p>}
        </section>
      )}
      {error && <p className="auth-message" role="alert">{error}</p>}
      <p className="bottom-note">Deine Einträge. Deine Familie. Deine Kontrolle.</p>
      <nav className="bottom-navigation" aria-label="Hauptnavigation">
        {navigation.map(({ id, label, Icon }) => (
          <button key={id} type="button" className={`bottom-nav-item${activeDestination === id ? " active" : ""}`} aria-current={activeDestination === id ? "page" : undefined} onClick={() => navigate(id)}>
            <span className="bottom-nav-icon"><Icon size={20} strokeWidth={activeDestination === id ? 2.4 : 1.8} /></span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
