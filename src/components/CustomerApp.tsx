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
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    api.getSession().then((s) => { setEmail(s?.email ?? null); setReady(true); });
    return api.onAuthChange((event, mail) => {
      setEmail(mail);
      setLogoutError('');
      if (event === 'PASSWORD_RECOVERY') { setAuthStart('reset-password'); setView('auth'); }
    });
  }, []);

  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (!ready) return null;
  if (view === 'auth') return <AuthFlow initialView={authStart} onBack={() => setView('portal')} onAuthenticated={(mail) => { setEmail(mail); setLogoutError(''); setView('portal'); }} />;
  return (
    <CustomerPortal
      isCustomer={!!email}
      logoutError={logoutError}
      onSignIn={() => { setAuthStart('sign-in'); setView('auth'); }}
      onStaffPortal={adminUrl ? () => { window.location.href = adminUrl; } : undefined}
      onLogout={async () => {
        setLogoutError('');
        try {
          await api.signOut();
          setEmail(null);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          setLogoutError(`Logout could not be confirmed: ${message}`);
        }
      }}
    />
  );
}
