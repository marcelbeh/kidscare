import { useEffect, useState, type FormEvent } from "react";
import { LogOut, Plus, Users, UserRound, RefreshCw, House, Thermometer, Pill, FileText, Pencil } from "lucide-react";
import type { Tables } from "../integrations/supabase/database.types";
import { createFamily, listMyFamilies, type FamilySummary } from "../lib/family-repository";
import { createChild, getSyncStatusForCurrentUser, listChildren, syncPendingChildren, updateChildAvatar } from "../lib/child-repository";
import type { SyncStatusSummary } from "../domain/sync-status";
import { supabase } from "../lib/supabase";
import { formatTimerCountdown, getMedicationTimer, MEDICATION_MINIMUM_INTERVAL_MS } from "../domain/medication-timer";
import BrandMark from "./BrandMark";
import { AvatarPicker, ChildAvatar, FamilyMascots } from "./FoxAvatar";
import { childAvatarFor, defaultChildAvatar, type ChildAvatarKey } from "../domain/child-avatar";
import HealthView from "./HealthView";

type ChildRecord = Tables<"children">;
type Destination = "home" | "children" | "fever" | "medications" | "reports";
type DashboardAdministration = { medication_id: string; administered_at: string };
type DashboardMedication = { id: string; name: string; active_ingredient: string | null };
type ChildSnapshot = { administrations: DashboardAdministration[]; medications: DashboardMedication[] };
const dashboardDate = (value: string) => new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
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
  const [newAvatarKey, setNewAvatarKey] = useState<ChildAvatarKey | null>(null);
  const [editingAvatarChildId, setEditingAvatarChildId] = useState<string | null>(null);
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
  const [dashboardHealthLoading, setDashboardHealthLoading] = useState(false);
  const [dashboardNow, setDashboardNow] = useState(Date.now());
  const runningTimers = children.flatMap((child) => dashboardMedications.flatMap((name) => {
    const snapshot = healthByChild[child.id];
    const medication = snapshot?.medications.find((item) => item.name.toLowerCase() === name.toLowerCase() || item.active_ingredient?.toLowerCase() === name.toLowerCase());
    const latest = medication ? snapshot?.administrations.find((entry) => entry.medication_id === medication.id) : undefined;
    const timer = getMedicationTimer(latest?.administered_at ?? null, dashboardNow);
    return timer.status === "waiting" ? [{ child, name, timer }] : [];
  }));

  function selectFamily(familyId: string) {
    setChildren([]);
    setHealthByChild({});
    setSelectedChild(null);
    setSelectedFamilyId(familyId);
  }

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
    setChildren([]);
    setHealthByChild({});
    if (!selectedFamilyId) {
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
    setHealthByChild({});
    if (!selectedFamilyId || children.length === 0 || !supabase) { setDashboardHealthLoading(false); return; }
    let active = true;
    setDashboardHealthLoading(true);
    const ids = children.map((child) => child.id);
    void Promise.all([
      supabase.from("medication_administrations").select("child_id,medication_id,administered_at").eq("family_id", selectedFamilyId).in("child_id", ids).is("deleted_at", null).gte("administered_at", new Date(Date.now() - MEDICATION_MINIMUM_INTERVAL_MS).toISOString()).order("administered_at", { ascending: false }),
      supabase.from("medications").select("id,name,active_ingredient,child_id").eq("family_id", selectedFamilyId).in("child_id", ids).is("deleted_at", null),
    ]).then(([administrations, meds]) => {
      if (!active) return;
      if (administrations.error || meds.error) { setError("Die Gesundheitsübersicht konnte nicht geladen werden."); return; }
      const byId: Record<string, ChildSnapshot> = {};
      children.forEach((child) => {
        const childMedications = (meds.data?.filter((row) => row.child_id === child.id) ?? []).map(({ id, name, active_ingredient }) => ({ id, name, active_ingredient }));
        byId[child.id] = {
          administrations: (administrations.data?.filter((row) => row.child_id === child.id) ?? []).map(({ medication_id, administered_at }) => ({ medication_id, administered_at })),
          medications: childMedications,
        };
      });
      setHealthByChild(byId);
    }).catch(() => { if (active) setError("Die Gesundheitsübersicht konnte nicht geladen werden."); }).finally(() => { if (active) setDashboardHealthLoading(false); });
    return () => { active = false; };
  }, [selectedFamilyId, children, selectedChild]);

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
        avatar_key: newAvatarKey ?? defaultChildAvatar(firstName),
        last_name: lastName || null,
        date_of_birth: dateOfBirth || null,
      });
      setFirstName("");
      setLastName("");
      setDateOfBirth("");
      setNewAvatarKey(null);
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

  async function handleAvatarChange(child: ChildRecord, avatarKey: ChildAvatarKey) {
    setBusy(true);
    setError("");
    try {
      const updated = await updateChildAvatar(child, avatarKey);
      setChildren((current) => current.map((item) => item.id === child.id ? updated : item));
      setEditingAvatarChildId(null);
      setNotice(`Avatar für ${child.first_name} gespeichert.`);
    } catch (avatarError) {
      setError(avatarError instanceof Error ? avatarError.message : "Das Tier-Avatar konnte nicht gespeichert werden.");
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
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="LEMA Startseite">
          <BrandMark />
          <span className="brand-copy"><strong>LEMA</strong><small>Fieber im Blick</small></span>
        </a>
        <button className="signout-button" onClick={handleSignOut}>
          <LogOut size={15} /> Abmelden
        </button>
      </header>

      {selectedChild ? (
        <HealthView key={selectedChild.id} child={selectedChild} children={children} onSelectChild={setSelectedChild} onBack={() => { setSelectedChild(null); setActiveDestination("children"); }} destination={activeDestination === "home" || activeDestination === "children" ? "fever" : activeDestination} />
      ) : <section className="welcome">
        {activeDestination === "home" ? <div className="dashboard-welcome"><div><p className="eyebrow">FIEBER IM BLICK</p><h1>Hallo 👋</h1><p className="intro">Alles im Blick für {children.length ? children.map((child) => child.first_name).join(" und ") : "eure Familie"}.</p></div><FamilyMascots className="welcome-foxes" firstTone={children[0] ? childAvatarFor(children[0]) : "fox"} secondTone={children[1] ? childAvatarFor(children[1]) : "mouse"}/></div> : <>
          <p className="eyebrow">{activeDestination === "children" ? "FAMILIE" : activeDestination === "fever" ? "GESUNDHEIT" : activeDestination === "medications" ? "VERLAUF" : "ÜBERSICHT"}</p>
          <h1>{activeDestination === "children" ? "Kinderprofile" : activeDestination === "fever" ? "Fieber" : activeDestination === "medications" ? "Medikamente" : "Berichte"}</h1>
        </>}
      </section>}

      {!online && !selectedChild && activeDestination === "home" && <p className="sync-note" role="status">Offline · gespeicherte Kinderprofile bleiben verfügbar.</p>}

      {!selectedChild && activeDestination === "home" && (loading ? <section className="children-card"><p className="intro">Familien werden geladen …</p></section> : <>
        <section className="children-card dashboard-family-card">
          <div className="section-heading"><div><p className="eyebrow">FAMILIE</p><h2>{families.find((family) => family.id === selectedFamilyId)?.name ?? "Willkommen bei LEMA"}</h2></div><span className="privacy-pill"><Users size={14}/>{children.length} {children.length === 1 ? "Kind" : "Kinder"}</span></div>
          {families.length > 1 && <div className="family-switcher">{families.map((family) => <button key={family.id} className={family.id === selectedFamilyId ? "family-chip active" : "family-chip"} onClick={() => selectFamily(family.id)} type="button">{family.name}</button>)}</div>}
          {families.length === 0 ? <p className="dashboard-family-names">Richte im Bereich „Kinder“ euren Familienbereich ein.</p> : <div className="dashboard-family-kids">{childrenLoading ? <p className="dashboard-family-names">Kinderprofile werden geladen …</p> : children.length ? children.map((child) => <span className="dashboard-kid" key={child.id}><ChildAvatar tone={childAvatarFor(child)}/>{child.first_name}</span>) : <p className="dashboard-family-names">Noch keine Kinderprofile</p>}</div>}
          <div className="dashboard-actions dashboard-primary-actions">
            <button type="button" disabled={!children.length} onClick={() => navigate("fever")}><Thermometer size={21}/><span>Messwert hinzufügen</span></button>
            <button type="button" disabled={!children.length} onClick={() => navigate("medications")}><Pill size={21}/><span>Medikamenteneinnahme</span></button>
          </div>
          {families.length === 0 && <button className="text-button" type="button" onClick={() => navigate("children")}>Familie einrichten</button>}
        </section>
        {runningTimers.length > 0 ? <section className="dashboard-timers" aria-label="Laufende Medikamenten-Timer">
          <div className="section-heading"><div><p className="eyebrow">LIVE</p><h2>Laufende Timer</h2></div></div>
          <div className="dashboard-timer-grid">{runningTimers.map(({ child, name, timer }) => <article className={`dashboard-timer-card timer-waiting timer-${name.toLowerCase()}`} key={`${child.id}-${name}`}>
            <div className="dashboard-timer-head"><h4>{name}</h4><span className="timer-status"><i aria-hidden="true"/>Läuft</span></div>
            <p className="timer-child-label"><ChildAvatar tone={childAvatarFor(child)}/>{child.first_name}</p>
            <strong className="timer-countdown">{formatTimerCountdown(timer.remainingMs)}</strong>
            <div className="timer-progress" role="progressbar" aria-label={`6-Stunden-Timer ${name} für ${child.first_name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(timer.progress * 100)}><span style={{ width: `${timer.progress * 100}%` }}/></div>
            {timer.lastTakenAt && <p className="timer-last-dose">Letzte Einnahme · {dashboardDate(timer.lastTakenAt)}</p>}
            {timer.earliestAt !== null && <p className="timer-next-dose">6-Stunden-Mindestabstand · frühestens {new Date(timer.earliestAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</p>}
          </article>)}</div>
        </section> : !childrenLoading && children.length > 0 ? <p className="dashboard-empty-timers">{dashboardHealthLoading ? "Timer werden geladen …" : "Keine laufenden Medikamenten-Timer."}</p> : null}
      </>)}

      {!selectedChild && activeDestination === "children" && (loading ? <section className="children-card"><p className="intro">Familien werden geladen …</p></section> : <section className="children-card" id="children-section">
        {families.length === 0 ? <>
          <div className="empty-state"><div className="empty-icon"><Users size={23}/></div><strong>Noch kein Familienbereich</strong><span>Erstelle euren Familienbereich, um Kinderprofile anzulegen.</span></div>
          <form className="family-form" onSubmit={handleCreateFamily}><label htmlFor="family-name">Name der Familie</label><input id="family-name" value={familyName} onChange={(event) => setFamilyName(event.target.value)} placeholder="z. B. Familie Baldauf" maxLength={120} required/><button className="primary-button" type="submit" disabled={busy}><Plus size={17}/>{busy ? "Wird angelegt …" : "Familie anlegen"}</button></form>
        </> : <>
          <div className="section-heading"><div><p className="eyebrow">FAMILIENBEREICH</p><h2>{families.find((family) => family.id === selectedFamilyId)?.name}</h2></div><span className="privacy-pill"><Users size={13}/>{families.length} {families.length === 1 ? "Familie" : "Familien"}</span></div>
          {families.length > 1 && <div className="family-switcher">{families.map((family) => <button key={family.id} className={family.id === selectedFamilyId ? "family-chip active" : "family-chip"} onClick={() => selectFamily(family.id)} type="button">{family.name}</button>)}</div>}
          <div className="section-heading child-heading"><div><p className="eyebrow">KINDERPROFILE</p><h2>{children.length} {children.length === 1 ? "Profil" : "Profile"}</h2></div><span className="action-icon"><UserRound size={18}/></span></div>
          {childrenLoading ? <p className="intro">Profile werden geladen …</p> : children.length === 0 ? <p className="intro">Lege das erste Kinderprofil an.</p> : <div className="family-list">{children.map((child) => <article className="family-row child-profile-row" key={child.id}>
            <button className="family-row-button child-profile-open" type="button" onClick={() => { setActiveDestination("fever"); setSelectedChild(child); }} aria-label={`Gesundheitsbereich für ${child.first_name} öffnen`}><ChildAvatar className="child-mascot-avatar" tone={childAvatarFor(child)}/><span className="dashboard-child-copy"><strong>{child.first_name} {child.last_name ?? ""}</strong><small>{child.date_of_birth ? `Geboren am ${new Date(child.date_of_birth + "T12:00:00").toLocaleDateString("de-DE")}` : "Geburtsdatum nicht hinterlegt"}</small></span><span className="action-arrow" aria-hidden="true">›</span></button>
            <button className="avatar-edit-button" type="button" aria-expanded={editingAvatarChildId === child.id} onClick={() => setEditingAvatarChildId(editingAvatarChildId === child.id ? null : child.id)}><Pencil size={14}/> Avatar</button>
            {editingAvatarChildId === child.id && <div className="profile-avatar-edit"><p className="eyebrow">TIER-AVATAR FÜR {child.first_name.toLocaleUpperCase("de-DE")}</p><AvatarPicker selected={childAvatarFor(child)} label={`Tier-Avatar für ${child.first_name} auswählen`} disabled={busy || !online} onSelect={(avatarKey) => void handleAvatarChange(child, avatarKey)}/></div>}
          </article>)}</div>}
          <form className="family-form child-form" onSubmit={handleCreateChild}><p className="eyebrow">KIND HINZUFÜGEN</p><label htmlFor="child-first-name">Vorname</label><input id="child-first-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={80} required/><label htmlFor="child-last-name">Nachname (optional)</label><input id="child-last-name" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={80}/><label htmlFor="child-dob">Geburtsdatum (optional)</label><input id="child-dob" type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)}/><p className="avatar-picker-label">Tier-Avatar</p><AvatarPicker selected={newAvatarKey ?? defaultChildAvatar(firstName)} onSelect={setNewAvatarKey}/><button className="primary-button" type="submit" disabled={busy || !selectedFamilyId}><Plus size={17}/>{busy ? "Wird gespeichert …" : "Kinderprofil anlegen"}</button></form>
        </>}
        {notice && <p className="success-message" role="status">{notice}</p>}
        {syncStatus.pending > 0 && <p className="sync-note" role="status"><RefreshCw size={13}/>{syncStatus.pending} {syncStatus.pending === 1 ? "Eintrag wartet" : "Einträge warten"} auf Synchronisierung.</p>}
        {syncStatus.failed > 0 && <div className="sync-warning" role="status"><span>{syncStatus.failed} {syncStatus.failed === 1 ? "Eintrag konnte" : "Einträge konnten"} nicht synchronisiert werden.</span><button type="button" className="text-button" onClick={() => void handleRetrySync()} disabled={!online}>Erneut versuchen</button></div>}
        {syncStatus.conflicts > 0 && <p className="sync-warning" role="status">{syncStatus.conflicts} Änderung braucht eine Prüfung. Es wurde nichts überschrieben.</p>}
      </section>)}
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
