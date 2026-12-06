import { useState, type FormEvent } from "react";
import { ArrowRight, HeartPulse, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function AuthScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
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
      const result = mode === "signin"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });

      if (result.error) {
        setMessage(result.error.code === "signup_disabled"
          ? "Die Registrierung ist für dieses Supabase-Projekt derzeit deaktiviert."
          : "Anmeldung nicht möglich. Bitte Zugangsdaten prüfen und erneut versuchen.");
        return;
      }

      if (mode === "signup" && !result.data.session) {
        setMessage("Bitte bestätige deine E-Mail-Adresse über den zugesandten Link.");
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
        <span className="brand-mark"><HeartPulse size={20} /></span>
        <span>KidsCare</span>
      </div>
      <section className="auth-card">
        <div className="auth-icon"><ShieldCheck size={22} /></div>
        <p className="eyebrow">GESCHÜTZTER FAMILIENBEREICH</p>
        <h1>{mode === "signin" ? "Willkommen zurück." : "Konto erstellen."}</h1>
        <p className="auth-intro">
          Gesundheitsdaten deiner Familie bleiben privat und sind nur nach Anmeldung zugänglich.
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
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>
            {busy ? "Einen Moment …" : mode === "signin" ? "Anmelden" : "Konto erstellen"}
            <ArrowRight size={16} />
          </button>
        </form>
        <button
          className="text-button"
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setMessage("");
          }}
        >
          {mode === "signin" ? "Noch kein Konto? Jetzt registrieren" : "Bereits registriert? Anmelden"}
        </button>
      </section>
      <p className="auth-footnote"><ShieldCheck size={14} /> Keine Werbung. Kein Tracking. Keine externe KI.</p>
    </main>
  );
}
