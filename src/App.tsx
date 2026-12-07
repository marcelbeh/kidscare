import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import AuthScreen from "./components/AuthScreen";
import FamilySetup from "./components/FamilySetup";
import BrandMark from "./components/BrandMark";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { protectExistingLocalData } from "./lib/local-crypto";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [localDataError, setLocalDataError] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    void Promise.all([supabase.auth.getSession(), protectExistingLocalData()])
      .then(([{ data }]) => {
        if (!active) return;
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLocalDataError(true);
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured) {
    return (
      <main className="auth-shell">
        <div className="auth-brand"><BrandMark/><span className="brand-copy"><strong>LEMA</strong><small>Fieber im Blick</small></span></div>
        <section className="auth-card">
          <p className="eyebrow">KONFIGURATION</p>
          <h1>Supabase verbinden.</h1>
          <p className="auth-intro">
            Hinterlege VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY in deiner lokalen Umgebung.
            Es wird kein geheimer Service-Key im Browser benötigt.
          </p>
        </section>
      </main>
    );
  }

  if (loading) {
    return <main className="auth-shell"><p className="intro">LEMA wird geladen …</p></main>;
  }

  if (localDataError) {
    return <main className="auth-shell"><section className="auth-card"><h1>Lokale Daten geschützt halten.</h1><p>LEMA konnte den lokalen Datenspeicher nicht sicher vorbereiten. Bitte lade die App erneut, bevor du fortfährst.</p></section></main>;
  }

  return session ? <FamilySetup /> : <AuthScreen />;
}
