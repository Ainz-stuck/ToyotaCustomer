'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthView } from './AuthFlow';
import { CustomerPortal } from './CustomerPortal';
import { api, type PortalVehicle } from '../lib/api';
import {
  createPortalHistory,
  jumpPortalHistory,
  type PortalHistory,
  PROTECTED_PORTAL_PAGES,
  sanitizePortalHistoryOnLogout,
} from '../lib/portal-navigation.mjs';

const AuthFlow = dynamic(() => import('./AuthFlow').then((m) => m.AuthFlow), {
  ssr: false,
});

type HistoryPayload = {
  portalAppView?: 'portal' | 'auth';
  portalNavIndex?: number;
};

export default function CustomerApp({
  initialVehicles = [],
}: {
  initialVehicles?: PortalVehicle[];
}) {
  const [email, setEmail] = useState<string | null>(null);
  const [view, setView] = useState<'portal' | 'auth'>('portal');
  const [authStart, setAuthStart] = useState<AuthView>('sign-in');
  const [logoutError, setLogoutError] = useState('');
  const [portalHistory, setPortalHistory] = useState<PortalHistory>(() => createPortalHistory());

  const emailRef = useRef<string | null>(null);
  const portalHistoryRef = useRef(portalHistory);
  useEffect(() => {
    emailRef.current = email;
  }, [email]);
  useEffect(() => {
    portalHistoryRef.current = portalHistory;
  }, [portalHistory]);

  const resetProtectedHistory = useCallback(() => {
    const current = portalHistoryRef.current;
    const sanitized = sanitizePortalHistoryOnLogout(current);
    if (sanitized === current) return;
    portalHistoryRef.current = sanitized;
    setPortalHistory(sanitized);
    if (typeof window !== 'undefined') {
      window.history.replaceState(
        { portalAppView: 'portal', portalNavIndex: sanitized.index },
        '',
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const syncPortalHistory = useCallback((nextHistory: PortalHistory, mode: 'push' | 'replace') => {
    const prevPage = portalHistoryRef.current.entries[portalHistoryRef.current.index]?.page;
    const nextPage = nextHistory.entries[nextHistory.index]?.page;
    portalHistoryRef.current = nextHistory;
    setPortalHistory(nextHistory);
    if (typeof window !== 'undefined') {
      const payload: HistoryPayload = { portalAppView: 'portal', portalNavIndex: nextHistory.index };
      if (mode === 'replace') window.history.replaceState(payload, '');
      else window.history.pushState(payload, '');
      if (nextPage && nextPage !== prevPage) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, []);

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
      } else if (!mail) {
        resetProtectedHistory();
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [resetProtectedHistory]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentState = window.history.state as HistoryPayload | null;
    if (!currentState?.portalAppView) {
      window.history.replaceState(
        { portalAppView: 'portal', portalNavIndex: portalHistoryRef.current.index },
        '',
      );
    }

    function handlePopState(event: PopStateEvent) {
      const state = event.state as HistoryPayload | null;
      if (!state || typeof state.portalNavIndex !== 'number') return;
      if (state.portalAppView === 'auth') {
        setView('auth');
        return;
      }
      setView('portal');
      const prev = portalHistoryRef.current;
      const prevPage = prev.entries[prev.index]?.page;
      const jumped = jumpPortalHistory(prev, state.portalNavIndex);
      const target = jumped.entries[jumped.index];
      const sanitized =
        !emailRef.current && target && PROTECTED_PORTAL_PAGES.includes(target.page);
      const nextHistory = sanitized ? sanitizePortalHistoryOnLogout(jumped) : jumped;
      portalHistoryRef.current = nextHistory;
      setPortalHistory(nextHistory);
      if (sanitized) {
        window.history.replaceState(
          { portalAppView: 'portal', portalNavIndex: nextHistory.index },
          '',
        );
      }
      if (nextHistory.entries[nextHistory.index]?.page !== prevPage) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function exitAuth() {
    const state = typeof window !== 'undefined' ? (window.history.state as HistoryPayload | null) : null;
    if (state?.portalAppView === 'auth') window.history.back();
    else setView('portal');
  }

  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (view === 'auth') {
    return (
      <AuthFlow
        initialView={authStart}
        onBack={exitAuth}
        onAuthenticated={(mail) => {
          setEmail(mail);
          setLogoutError('');
          exitAuth();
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
      history={portalHistory}
      onHistoryChange={syncPortalHistory}
      onSignIn={() => {
        setAuthStart('sign-in');
        setView('auth');
        if (typeof window !== 'undefined') {
          window.history.pushState(
            { portalAppView: 'auth', portalNavIndex: portalHistoryRef.current.index },
            '',
          );
        }
      }}
      onStaffPortal={adminUrl ? () => { window.location.href = adminUrl; } : undefined}
      onLogout={async () => {
        setLogoutError('');
        try {
          await api.signOut();
          setEmail(null);
          resetProtectedHistory();
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          setLogoutError(`Logout could not be confirmed: ${message}`);
        }
      }}
    />
  );
}
