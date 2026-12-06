import { useEffect, useState, type FormEvent } from "react";
import { LogOut, Plus, Users } from "lucide-react";
import { createFamily, listMyFamilies, type FamilySummary } from "../lib/family-repository";
import { supabase } from "../lib/supabase";

export default function FamilySetup() {
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [familyName, setFamilyName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refreshFamilies() {
    setLoading(true);
    setError("");
    try {
      setFamilies(await listMyFamilies());
    } catch {
      setError("Die Familienübersicht konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshFamilies();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createFamily(familyName);
      setFamilyName("");
      await refreshFamilies();
    } catch {
      setError("Die Familie konnte nicht angelegt werden. Bitte erneut versuchen.");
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
        <a className="brand" href="/" aria-label="KidsCare Startseite">
          <span className="brand-mark"><Users size={19} /></span>
          <span>KidsCare</span>
        </a>
        <button className="signout-button" onClick={handleSignOut}>
          <LogOut size={15} /> Abmelden
        </button>
      </header>

      <section className="welcome">
        <p className="eyebrow">FAMILIENBEREICH</p>
        <h1>Ein sicherer Ort für eure Gesundheitsdaten.</h1>
        <p className="intro">Lege eine Familie an. Kinderprofile und Dokumentation folgen als nächste Schritte.</p>
      </section>

      {loading ? (
        <section className="children-card"><p className="intro">Familien werden geladen …</p></section>
      ) : families.length > 0 ? (
        <section className="children-card">
          <p className="eyebrow">DEINE FAMILIEN</p>
          <h2>Familienübersicht</h2>
          <div className="family-list">
            {families.map((family) => (
              <article className="family-row" key={family.id}>
                <span className="action-icon"><Users size={19} /></span>
                <span><strong>{family.name}</strong><small>Familienbereich angelegt</small></span>
              </article>
            ))}
          </div>
          <p className="coming-soon">Kinderprofile und Einladungen werden als Nächstes ergänzt.</p>
        </section>
      ) : (
        <section className="children-card">
          <div className="empty-state">
            <div className="empty-icon"><Users size={23} /></div>
            <strong>Noch kein Familienbereich</strong>
            <span>Erstelle einen Familienbereich, damit eure Einträge später sicher zusammengeführt werden können.</span>
          </div>
          <form className="family-form" onSubmit={handleCreate}>
            <label htmlFor="family-name">Name des Familienbereichs</label>
            <input
              id="family-name"
              value={familyName}
              onChange={(event) => setFamilyName(event.target.value)}
              placeholder="z. B. Unsere Familie"
              maxLength={120}
              required
            />
            {error && <p className="auth-message" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={busy}>
              <Plus size={17} /> {busy ? "Wird angelegt …" : "Familie anlegen"}
            </button>
          </form>
        </section>
      )}
      {error && families.length > 0 && <p className="auth-message" role="alert">{error}</p>}
    </main>
  );
}
