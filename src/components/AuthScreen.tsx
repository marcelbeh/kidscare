import { useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import BrandMark from "./BrandMark";

export default function AuthScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");

    try {
      const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) {
        setMessage("Anmeldung nicht möglich. Bitte Zugangsdaten prüfen und erneut versuchen.");
      }
    } catch {
      setMessage("Keine Verbindung möglich. Bitte prüfe deine Internetverbindung und versuche es erneut.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-brand">
        <BrandMark />
        <span className="brand-copy"><strong>LEMA</strong><small>Fieber im Blick</small></span>
      </div>
      <section className="auth-card">
        <div className="auth-icon"><ShieldCheck size={22} /></div>
        <p className="eyebrow">GESCHÜTZTER FAMILIENBEREICH</p>
        <h1>Willkommen zurück.</h1>
        <p className="auth-intro">
          Melde dich an, um euren geschützten Familienbereich zu öffnen.
        </p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="auth-email">E-Mail-Adresse</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <label htmlFor="auth-password">Passwort</label>
          <input
            id="auth-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>
            {busy ? "Einen Moment …" : "Anmelden"}
            <ArrowRight size={16} />
          </button>
        </form>
      </section>
      <p className="auth-footnote"><ShieldCheck size={14} /> Keine Werbung. Kein Tracking. Keine externe KI.</p>
    </main>
  );
}
