import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import AuthScreen from "./components/AuthScreen";
import FamilySetup from "./components/FamilySetup";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured) {
    return (
      <main className="auth-shell">
        <div className="auth-brand"><span className="brand-mark">K</span><span>KidsCare</span></div>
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
    return <main className="auth-shell"><p className="intro">KidsCare wird geladen …</p></main>;
  }

  return session ? <FamilySetup /> : <AuthScreen />;
}
