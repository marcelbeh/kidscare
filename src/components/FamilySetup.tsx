import { useEffect, useState, type FormEvent } from "react";
import { LogOut, Plus, Users, UserRound, RefreshCw, House, Thermometer, Pill, FileText } from "lucide-react";
import type { Tables } from "../integrations/supabase/database.types";
import { createFamily, listMyFamilies, type FamilySummary } from "../lib/family-repository";
import { createChild, getSyncStatusForCurrentUser, listChildren, syncPendingChildren } from "../lib/child-repository";
import type { SyncStatusSummary } from "../domain/sync-status";
import { supabase } from "../lib/supabase";
import HealthView from "./HealthView";

type ChildRecord = Tables<"children">;
type Destination = "home" | "children" | "fever" | "medications" | "reports";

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
                  <span><strong>{child.first_name} {child.last_name ?? ""}</strong><small>{child.date_of_birth ? new Date(child.date_of_birth + "T12:00:00").toLocaleDateString("de-DE") : "Geburtsdatum nicht hinterlegt"}</small></span>
                  <span className="action-arrow" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          )}
          {children.length > 0 && <div className="dashboard-overview"><div className="section-heading"><div><p className="eyebrow">HEUTE</p><h2>Gesundheit im Blick</h2></div><span className="status-dot" /></div><p className="dashboard-hint">Wähle ein Profil, um letzte Messwerte, Medikamentengaben und Timer zu sehen.</p><div className="dashboard-actions"><button type="button" onClick={() => navigate("fever")}><Thermometer size={17}/><span>Messen</span></button><button type="button" onClick={() => navigate("medications")}><Pill size={17}/><span>Medikamente</span></button><button type="button" onClick={() => navigate("reports")}><FileText size={17}/><span>PDF-Bericht</span></button></div></div>}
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
