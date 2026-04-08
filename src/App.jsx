import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import AuthPanel from './components/AuthPanel';
import FinanceApp from './FinanceApp';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">Carregando...</div>;
  }

  if (!session) {
    return <AuthPanel />;
  }

  return <FinanceApp session={session} />;
}
