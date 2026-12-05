'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { AuthView } from './AuthFlow';
import { CustomerPortal } from './CustomerPortal';
import { api, type PortalVehicle } from '../lib/api';

const AuthFlow = dynamic(() => import('./AuthFlow').then((m) => m.AuthFlow), {
  ssr: false,
});

export default function CustomerApp({
  initialVehicles = [],
}: {
  initialVehicles?: PortalVehicle[];
}) {
  const [email, setEmail] = useState<string | null>(null);
  const [view, setView] = useState<'portal' | 'auth'>('portal');
  const [authStart, setAuthStart] = useState<AuthView>('sign-in');
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    let active = true;
    api.getSession().then((s) => {
      if (active) setEmail(s?.email ?? null);
    });
    const unsubscribe = api.onAuthChange((event, mail) => {
      setEmail(mail);
      setLogoutError('');
      if (event === 'PASSWORD_RECOVERY') {
        setAuthStart('reset-password');
        setView('auth');
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (view === 'auth') {
    return (
      <AuthFlow
        initialView={authStart}
        onBack={() => setView('portal')}
        onAuthenticated={(mail) => {
          setEmail(mail);
          setLogoutError('');
          setView('portal');
        }}
      />
    );
  }
  return (
    <CustomerPortal
      initialVehicles={initialVehicles}
      isCustomer={!!email}
      customerEmail={email}
      logoutError={logoutError}
      onSignIn={() => {
        setAuthStart('sign-in');
        setView('auth');
      }}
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
