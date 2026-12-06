import { Activity, CalendarDays, ClipboardList, HeartPulse, Plus, ShieldCheck, Users } from "lucide-react";

const actions = [
  { label: "Temperatur erfassen", detail: "Messwert und Messmethode dokumentieren", icon: Activity },
  { label: "Symptom notieren", detail: "Beobachtungen festhalten", icon: ClipboardList },
  { label: "Eintrag hinzufügen", detail: "Eine neue Notiz anlegen", icon: Plus },
];

export default function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="KidsCare Startseite">
          <span className="brand-mark"><HeartPulse size={19} strokeWidth={2.2} /></span>
          <span>KidsCare</span>
        </a>
        <span className="privacy-pill"><ShieldCheck size={14} /> Privat & sicher</span>
      </header>

      <section className="welcome">
        <p className="eyebrow">FAMILIENÜBERSICHT</p>
        <h1>Gesundheit im Blick.</h1>
        <p className="intro">Alle wichtigen Beobachtungen und Einträge an einem Ort.</p>
      </section>

      <section className="children-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DEINE FAMILIE</p>
            <h2>Kinderprofile</h2>
          </div>
          <button className="icon-button" aria-label="Kind hinzufügen"><Plus size={19} /></button>
        </div>
        <div className="empty-state">
          <div className="empty-icon"><Users size={23} /></div>
          <strong>Noch keine Kinderprofile</strong>
          <span>Lege ein Profil an, um Gesundheitsdaten übersichtlich zu dokumentieren.</span>
          <button className="primary-button"><Plus size={17} /> Erstes Profil anlegen</button>
        </div>
      </section>

      <section className="quick-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SCHNELLERFASSUNG</p>
            <h2>Was möchtest du tun?</h2>
          </div>
        </div>
        <div className="action-list">
          {actions.map(({ label, detail, icon: Icon }) => (
            <button className="action-row" key={label} disabled>
              <span className="action-icon"><Icon size={19} /></span>
              <span className="action-copy"><strong>{label}</strong><small>{detail}</small></span>
              <span className="action-arrow">›</span>
            </button>
          ))}
        </div>
        <p className="coming-soon">Die Erfassung wird in den nächsten Entwicklungsphasen aktiviert.</p>
      </section>

      <footer className="bottom-note">
        <CalendarDays size={15} />
        <span>Deine Einträge. Deine Familie. Deine Kontrolle.</span>
      </footer>
    </main>
  );
}
