'use client';
import { useEffect, useState } from 'react';
import { AuthFlow, type AuthView } from './AuthFlow';
import { CustomerPortal } from './CustomerPortal';
import { api } from '../lib/api';

export default function CustomerApp() {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [view, setView] = useState<'portal' | 'auth'>('portal');
  const [authStart, setAuthStart] = useState<AuthView>('sign-in');

  useEffect(() => {
    api.getSession().then((s) => { setEmail(s?.email ?? null); setReady(true); });
    return api.onAuthChange((event, mail) => {
      setEmail(mail);
      if (event === 'PASSWORD_RECOVERY') { setAuthStart('reset-password'); setView('auth'); }
    });
  }, []);

  if (!ready) return null;
  if (view === 'auth') return <AuthFlow initialView={authStart} onBack={() => setView('portal')} onAuthenticated={(mail) => { setEmail(mail); setView('portal'); }} />;
  return (
    <CustomerPortal
      isCustomer={!!email}
      onSignIn={() => { setAuthStart('sign-in'); setView('auth'); }}
      onStaffPortal={() => { const u = process.env.NEXT_PUBLIC_ADMIN_URL; if (u) window.location.href = u; }}
      onLogout={() => { api.signOut().then(() => setEmail(null)); }}
    />
  );
}
