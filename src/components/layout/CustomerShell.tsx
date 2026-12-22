'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  createContext,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AuthView } from '@/components/auth/AuthFlow';
import { type AccountTab, Bezel, BrandLogo } from '@/components/layout/PortalShared';
import {
  CtaPill,
  IconArrowUpRight,
  IconBell,
  IconBookmark,
  IconChevronDown,
  IconLogOut,
  IconUser,
} from '@/components/ui/Icons';
import { DEALERSHIP_NAME } from '@/lib/supabase/config';
import {
  api,
  type Inquiry,
  type Notice,
  type PortalVehicle,
  type Profile,
  type TestDrive,
} from '@/lib/utils/api';

const AuthFlow = dynamic(() => import('@/components/auth/AuthFlow').then((m) => m.AuthFlow), {
  ssr: false,
});

type AccountListState<T> = {
  key: string;
  items: T[];
  loaded: boolean;
  error: string;
};

type CustomerContextValue = {
  vehicles: PortalVehicle[];
  vehiclesLoaded: boolean;
  vehicleLoadError: string;
  isCustomer: boolean;
  sessionChecked: boolean;
  customerEmail: string | null;
  savedIds: string[];
  savedLoaded: boolean;
  savedLoadError: string;
  inquiries: Inquiry[];
  inquiriesLoaded: boolean;
  inquiriesLoadError: string;
  testDrives: TestDrive[];
  testDrivesLoaded: boolean;
  testDrivesLoadError: string;
  notices: Notice[];
  noticesLoaded: boolean;
  noticesLoadError: string;
  profile: Profile | null;
  profileLoaded: boolean;
  profileLoadError: string;
  openSignIn: (initialView?: AuthView, nextHref?: string) => void;
  goBack: (fallbackHref: string) => void;
  toggleSaved: (id: string) => void;
  refreshTestDrives: () => void;
  refreshAccountTab: (tab: AccountTab) => void;
  onInquiryCreated: (item: Inquiry) => void;
  onInquiryCancelled: (id: string) => void;
  onTestDriveCancelled: (id: string) => void;
  onProfileSaved: (saved: Profile) => void;
};

const CustomerContext = createContext<CustomerContextValue | null>(null);

export function useCustomer(): CustomerContextValue {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer must be used within CustomerShell.');
  return ctx;
}

function emptyListState<T>(): AccountListState<T> {
  return { key: '', items: [], loaded: false, error: '' };
}

function readListState<T>(isCustomer: boolean, accountKey: string, state: AccountListState<T>) {
  return {
    items: isCustomer && state.key === accountKey ? state.items : [],
    loaded: isCustomer && state.key === accountKey && state.loaded,
    error: isCustomer && state.key === accountKey ? state.error : '',
  };
}

function syncAccountList<T>(
  fetchList: () => Promise<T[]>,
  accountKey: string,
  seq: number,
  seqRef: { current: number },
  isActive: () => boolean,
  setState: (updater: AccountListState<T> | ((prev: AccountListState<T>) => AccountListState<T>)) => void,
  onDone?: () => void,
) {
  fetchList()
    .then((items) => {
      if (isActive() && seqRef.current === seq) {
        setState({ key: accountKey, items, loaded: true, error: '' });
      }
    })
    .catch((error: Error) => {
      if (!isActive() || seqRef.current !== seq) return;
      setState((prev) => ({
        key: accountKey,
        items: prev.key === accountKey ? prev.items : [],
        loaded: true,
        error: prev.key === accountKey && prev.items.length > 0 ? '' : error.message,
      }));
    })
    .finally(() => {
      onDone?.();
    });
}

function syncProfileState(
  accountKey: string,
  seq: number,
  seqRef: { current: number },
  isActive: () => boolean,
  setState: (
    updater:
      | { key: string; profile: Profile | null; loaded: boolean; error: string }
      | ((prev: { key: string; profile: Profile | null; loaded: boolean; error: string }) => {
          key: string;
          profile: Profile | null;
          loaded: boolean;
          error: string;
        }),
  ) => void,
  onDone?: () => void,
) {
  api
    .getProfile()
    .then((p) => {
      if (isActive() && seqRef.current === seq) {
        setState({ key: accountKey, profile: p, loaded: true, error: '' });
      }
    })
    .catch((error: Error) => {
      if (!isActive() || seqRef.current !== seq) return;
      setState((prev) => ({
        key: accountKey,
        profile: prev.key === accountKey ? prev.profile : null,
        loaded: true,
        error: prev.key === accountKey && prev.profile ? '' : error.message,
      }));
    })
    .finally(() => {
      onDone?.();
    });
}

const portalNavigation: Array<{ id: string; href: string; label: string; protected?: boolean }> = [
  { id: 'home', href: '/', label: 'Home' },
  { id: 'vehicles', href: '/catalog', label: 'Vehicles' },
  { id: 'test-drive', href: '/test-drive', label: 'Test Drive', protected: true },
  { id: 'test-drives', href: '/account?tab=test-drives', label: 'My Test Drives', protected: true },
  { id: 'inquiries', href: '/account?tab=inquiries', label: 'Inquiries & services', protected: true },
  { id: 'help', href: '/help', label: 'Help' },
];

function PortalHeaderContent({
  initials,
  isCustomer,
  onSignIn,
  onLogout,
  onRouteVisit,
}: {
  initials: string;
  isCustomer: boolean;
  onSignIn: (initialView?: AuthView, nextHref?: string) => void;
  onLogout: () => void;
  onRouteVisit: (routeKey: string) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const activeTab = searchParams.get('tab') || 'profile';
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onRouteVisit(pathname === '/catalog' ? '/catalog' : `${pathname}?${searchKey}`);
  }, [pathname, searchKey, onRouteVisit]);

  useEffect(() => {
    if (!accountOpen) return;
    function closeAccount() {
      setAccountOpen(false);
    }
    function handleOutside(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        closeAccount();
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeAccount();
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('popstate', closeAccount);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('popstate', closeAccount);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const desktopQuery = window.matchMedia('(min-width: 1081px)');
    function closeMenu() {
      setMenuOpen(false);
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeMenu();
    }
    function handleDesktopChange(event: MediaQueryListEvent) {
      if (event.matches) closeMenu();
    }
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('popstate', closeMenu);
    desktopQuery.addEventListener('change', handleDesktopChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('popstate', closeMenu);
      desktopQuery.removeEventListener('change', handleDesktopChange);
    };
  }, [menuOpen]);

  function isNavActive(id: string): boolean {
    if (id === 'home') return pathname === '/';
    if (id === 'vehicles') return pathname === '/catalog' || pathname.startsWith('/vehicles/');
    if (id === 'test-drive') return pathname === '/test-drive';
    if (id === 'help') return pathname === '/help';
    if (pathname === '/account') return activeTab === id;
    return false;
  }

  function handleNavClick(
    event: ReactMouseEvent<HTMLAnchorElement>,
    href: string,
    isProtected?: boolean,
  ) {
    setMenuOpen(false);
    setAccountOpen(false);
    if (isProtected && !isCustomer) {
      event.preventDefault();
      onSignIn('sign-in', href);
    }
  }

  return (
    <>
      <div className="portal-header-wrap">
        <header className="portal-header">
          <Link
            href="/"
            className="portal-brand-button"
            onClick={() => {
              setMenuOpen(false);
              setAccountOpen(false);
            }}
          >
            <BrandLogo tone="light" className="brand-logo-header" priority />
            <small>Customer Portal</small>
          </Link>

          <nav className="portal-nav-desktop" aria-label="Primary">
            {portalNavigation.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={isNavActive(item.id) ? 'active' : ''}
                onClick={(event) => handleNavClick(event, item.href, item.protected)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="portal-account-actions" ref={accountRef}>
            {isCustomer ? (
              <>
                <button
                  type="button"
                  className="account-trigger"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Customer account menu"
                  onClick={() => setAccountOpen((open) => !open)}
                >
                  <span className="account-trigger-avatar">{initials || '•'}</span>
                  <span>Account</span>
                  <IconChevronDown />
                </button>
                {accountOpen && (
                  <Bezel className="account-dropdown" coreClassName="account-dropdown-inner">
                    <div role="menu">
                      <Link
                        href="/account?tab=saved"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                      >
                        <IconBookmark />
                        <span>Saved vehicles</span>
                      </Link>
                      <Link
                        href="/account?tab=notifications"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                      >
                        <IconBell />
                        <span>Notifications</span>
                      </Link>
                      <Link
                        href="/account?tab=profile"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                      >
                        <IconUser />
                        <span>My account</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        className="is-danger"
                        onClick={() => {
                          setAccountOpen(false);
                          onLogout();
                        }}
                      >
                        <IconLogOut />
                        <span>Log out</span>
                      </button>
                    </div>
                  </Bezel>
                )}
              </>
            ) : (
              <CtaPill className="header-signin-pill" onClick={() => onSignIn('sign-in')}>
                Customer sign in
              </CtaPill>
            )}
          </div>

          <button
            type="button"
            className={`portal-menu ${menuOpen ? 'is-open' : ''}`}
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span />
            <span />
            <span />
          </button>
        </header>
      </div>

      <div className={`portal-drawer ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen}>
        <nav className="portal-drawer-list" aria-label="Mobile navigation">
          {portalNavigation.map((item, idx) => (
            <div
              key={item.id}
              className="portal-drawer-item"
              style={{ transitionDelay: menuOpen ? `${80 + idx * 55}ms` : '0ms' }}
            >
              <Link
                href={item.href}
                tabIndex={menuOpen ? 0 : -1}
                className={isNavActive(item.id) ? 'active' : ''}
                onClick={(event) => handleNavClick(event, item.href, item.protected)}
              >
                <span>{item.label}</span>
                <IconArrowUpRight />
              </Link>
            </div>
          ))}

          {isCustomer && (
            <>
              <div className="portal-drawer-divider" />
              {[
                { id: 'saved', href: '/account?tab=saved', label: 'Saved vehicles' },
                { id: 'notifications', href: '/account?tab=notifications', label: 'Notifications' },
                { id: 'profile', href: '/account?tab=profile', label: 'My account' },
              ].map((item, idx) => (
                <div
                  key={item.id}
                  className="portal-drawer-item"
                  style={{ transitionDelay: menuOpen ? `${80 + (portalNavigation.length + idx) * 55}ms` : '0ms' }}
                >
                  <Link
                    href={item.href}
                    tabIndex={menuOpen ? 0 : -1}
                    className={isNavActive(item.id) ? 'active' : ''}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>{item.label}</span>
                    <IconArrowUpRight />
                  </Link>
                </div>
              ))}
              <div
                className="portal-drawer-item"
                style={{ transitionDelay: menuOpen ? `${80 + (portalNavigation.length + 3) * 55}ms` : '0ms' }}
              >
                <button
                  type="button"
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                >
                  <span>Log out</span>
                  <IconLogOut />
                </button>
              </div>
            </>
          )}
        </nav>
      </div>
    </>
  );
}

function PortalFooter({
  isCustomer,
  onSignIn,
  onStaffPortal,
}: {
  isCustomer: boolean;
  onSignIn: (initialView?: AuthView, nextHref?: string) => void;
  onStaffPortal?: () => void;
}) {
  const [year, setYear] = useState(2026);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setYear(new Date().getFullYear()));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const photoCredits = [
    ['Fortuner — Matti Blume', 'https://commons.wikimedia.org/wiki/File:Toyota_Fortuner,_Cape_Town_(P1060077).jpg'],
    ['Vios — Ethan Llamas', 'https://commons.wikimedia.org/wiki/File:2022_Toyota_Vios_GR-S_20221010.jpg'],
    ['Hilux — TTTNIS', 'https://commons.wikimedia.org/wiki/File:2026_Toyota_Hilux_Z.jpg'],
    ['Corolla Cross — Elise240SX', 'https://commons.wikimedia.org/wiki/File:2022_Toyota_Corolla_Cross_L_FWD,_Front_Left,_11-21-2021.jpg'],
    ['Innova — Ethan Llamas', 'https://commons.wikimedia.org/wiki/File:2024_Toyota_Innova_2.8_V_in_White_Pearl_Crystal_Shine,_front_left.jpg'],
    ['Raize — Andra Febrian', 'https://commons.wikimedia.org/wiki/File:2021_Toyota_Raize_1.0T_G_(Indonesia)_front_view.jpg'],
  ];

  function guardProtected(event: ReactMouseEvent<HTMLAnchorElement>, href: string) {
    if (!isCustomer) {
      event.preventDefault();
      onSignIn('sign-in', href);
    }
  }

  return (
    <footer className="portal-footer">
      <div className="portal-footer-inner">
        <div className="portal-footer-grid">
          <div className="portal-footer-brand">
            <BrandLogo tone="dark" className="brand-logo-footer" />
            <p>Explore Toyota vehicles, compare specifications, and schedule personalized test drives with our dealership team.</p>
          </div>
          <div className="portal-footer-col">
            <strong>Explore</strong>
            <Link href="/catalog">Vehicles</Link>
            <Link href="/test-drive" onClick={(e) => guardProtected(e, '/test-drive')}>
              Book a test drive
            </Link>
            <Link href="/account?tab=inquiries" onClick={(e) => guardProtected(e, '/account?tab=inquiries')}>
              Inquiries &amp; services
            </Link>
          </div>
          <div className="portal-footer-col">
            <strong>Customer</strong>
            <Link href="/account?tab=profile" onClick={(e) => guardProtected(e, '/account?tab=profile')}>
              My account
            </Link>
            <Link href="/account?tab=saved" onClick={(e) => guardProtected(e, '/account?tab=saved')}>
              Saved vehicles
            </Link>
            <Link href="/help">Help &amp; support</Link>
          </div>
        </div>

        <div className="portal-footer-bottom">
          <p className="portal-copyright">
            © {year} {DEALERSHIP_NAME}. All rights reserved.
          </p>
          {onStaffPortal && (
            <button type="button" className="staff-portal-link" onClick={onStaffPortal}>
              <span>Staff portal</span>
              <IconArrowUpRight />
            </button>
          )}
        </div>

        <p className="portal-photo-credits">
          Model-matched Toyota photos (year/trim may differ):{' '}
          {photoCredits.map(([label, url], index) => (
            <span key={url}>
              {index > 0 && '; '}
              <a href={url} target="_blank" rel="noreferrer">
                {label}
              </a>
            </span>
          ))}
          . Sources: Wikimedia Commons under{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
            CC BY-SA 4.0
          </a>
          , except the Hilux image (CC0).
        </p>
      </div>
    </footer>
  );
}

export function CustomerShell({
  initialVehicles = [],
  children,
}: {
  initialVehicles?: PortalVehicle[];
  children: ReactNode;
}) {
  const router = useRouter();
  const hasInitialVehicles = initialVehicles.length > 0;
  const [email, setEmail] = useState<string | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authStart, setAuthStart] = useState<AuthView>('sign-in');
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState('');

  const [vehicles, setVehicles] = useState<PortalVehicle[]>(initialVehicles);
  const [vehiclesLoaded, setVehiclesLoaded] = useState(hasInitialVehicles);
  const [vehicleLoadError, setVehicleLoadError] = useState('');

  const isCustomer = Boolean(email);
  const accountKey = isCustomer ? (email ?? '__customer__') : '';
  const [savedAccount, setSavedAccount] = useState<{
    key: string;
    ids: string[];
    loaded: boolean;
    error: string;
  }>({ key: '', ids: [], loaded: false, error: '' });
  const [profileAccount, setProfileAccount] = useState<{
    key: string;
    profile: Profile | null;
    loaded: boolean;
    error: string;
  }>({ key: '', profile: null, loaded: false, error: '' });
  const [inquiriesAccount, setInquiriesAccount] = useState<AccountListState<Inquiry>>(emptyListState);
  const [testDrivesAccount, setTestDrivesAccount] = useState<AccountListState<TestDrive>>(emptyListState);
  const [noticesAccount, setNoticesAccount] = useState<AccountListState<Notice>>(emptyListState);
  const [actionErrorState, setActionErrorState] = useState<{ key: string; message: string }>({
    key: '',
    message: '',
  });

  const inquiriesSeqRef = useRef(0);
  const testDrivesSeqRef = useRef(0);
  const noticesSeqRef = useRef(0);
  const savedSeqRef = useRef(0);
  const profileSeqRef = useRef(0);
  const vehiclesSeqRef = useRef(0);
  const inFlightRef = useRef(new Map<string, number>());
  const hasVehiclesRef = useRef(hasInitialVehicles);
  const internalDepthRef = useRef(0);
  const lastRouteKeyRef = useRef<string | null>(null);
  const steppingBackRef = useRef(false);

  const savedIds = useMemo(
    () => (isCustomer && savedAccount.key === accountKey ? savedAccount.ids : []),
    [isCustomer, savedAccount, accountKey],
  );
  const savedLoaded = isCustomer && savedAccount.key === accountKey && savedAccount.loaded;
  const savedLoadError = isCustomer && savedAccount.key === accountKey ? savedAccount.error : '';
  const profile = isCustomer && profileAccount.key === accountKey ? profileAccount.profile : null;
  const profileLoaded = isCustomer && profileAccount.key === accountKey && profileAccount.loaded;
  const identityError = isCustomer && profileAccount.key === accountKey ? profileAccount.error : '';
  const initials = ((profile?.firstName[0] ?? '') + (profile?.lastName[0] ?? '')).toUpperCase();
  const inquiriesState = readListState(isCustomer, accountKey, inquiriesAccount);
  const testDrivesState = readListState(isCustomer, accountKey, testDrivesAccount);
  const noticesState = readListState(isCustomer, accountKey, noticesAccount);
  const actionError = actionErrorState.key === accountKey ? actionErrorState.message : '';

  useEffect(() => {
    let active = true;
    const normalizeEmail = (mail: string | null | undefined) => mail?.trim().toLowerCase() || null;
    api
      .getSession()
      .then((s) => {
        if (!active) return;
        setEmail(normalizeEmail(s?.email));
        setSessionChecked(true);
      })
      .catch(() => {
        if (active) setSessionChecked(true);
      });
    const unsubscribe = api.onAuthChange((event, mail) => {
      setEmail(normalizeEmail(mail));
      setSessionChecked(true);
      setLogoutError('');
      if (event === 'PASSWORD_RECOVERY') {
        setAuthStart('reset-password');
        setAuthOpen(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshVehicles = () => {
      const seq = ++vehiclesSeqRef.current;
      api
        .listVehicles()
        .then((items) => {
          if (!active || vehiclesSeqRef.current !== seq) return;
          hasVehiclesRef.current = true;
          setVehicles(items);
          setVehicleLoadError('');
          setVehiclesLoaded(true);
        })
        .catch((error: Error) => {
          if (!active || vehiclesSeqRef.current !== seq) return;
          if (!hasVehiclesRef.current) setVehicleLoadError(error.message);
          setVehiclesLoaded(true);
        });
    };
    if (!hasInitialVehicles) refreshVehicles();
    const unsubscribe = api.subscribeTableChanges(['vehicles'], refreshVehicles, 'public-vehicles');
    return () => {
      active = false;
      unsubscribe();
    };
  }, [hasInitialVehicles]);

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    const seq = ++savedSeqRef.current;
    api
      .listSaved()
      .then((items) => {
        if (!active || savedSeqRef.current !== seq) return;
        setSavedAccount({ key: accountKey, ids: items, loaded: true, error: '' });
      })
      .catch((error: Error) => {
        if (!active || savedSeqRef.current !== seq) return;
        setSavedAccount({ key: accountKey, ids: [], loaded: true, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [isCustomer, accountKey]);

  const fetchAccountResource = useCallback(
    (tab: Exclude<AccountTab, 'saved'>, force = false, isActive: () => boolean = () => true) => {
      if (!isCustomer) return;
      const inflightKey = `${accountKey}:${tab}`;
      if (!force && inFlightRef.current.has(inflightKey)) return;
      const seq =
        tab === 'inquiries'
          ? ++inquiriesSeqRef.current
          : tab === 'test-drives'
            ? ++testDrivesSeqRef.current
            : tab === 'notifications'
              ? ++noticesSeqRef.current
              : ++profileSeqRef.current;
      inFlightRef.current.set(inflightKey, seq);
      const done = () => {
        if (inFlightRef.current.get(inflightKey) === seq) inFlightRef.current.delete(inflightKey);
      };
      if (tab === 'inquiries') {
        syncAccountList(api.listInquiries, accountKey, seq, inquiriesSeqRef, isActive, setInquiriesAccount, done);
      } else if (tab === 'test-drives') {
        syncAccountList(api.listTestDrives, accountKey, seq, testDrivesSeqRef, isActive, setTestDrivesAccount, done);
      } else if (tab === 'notifications') {
        syncAccountList(api.listNotifications, accountKey, seq, noticesSeqRef, isActive, setNoticesAccount, done);
      } else {
        syncProfileState(accountKey, seq, profileSeqRef, isActive, setProfileAccount, done);
      }
    },
    [isCustomer, accountKey],
  );

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    const isActive = () => active;

    fetchAccountResource('inquiries', false, isActive);
    fetchAccountResource('test-drives', false, isActive);
    fetchAccountResource('notifications', false, isActive);
    fetchAccountResource('profile', false, isActive);

    const unsubscribe = api.subscribeTableChanges(
      ['inquiries_services', 'test_drives', 'notifications'],
      (table) => {
        if (table === 'inquiries_services') fetchAccountResource('inquiries', true, isActive);
        else if (table === 'test_drives') fetchAccountResource('test-drives', true, isActive);
        else if (table === 'notifications') fetchAccountResource('notifications', true, isActive);
      },
      `customer-live-${accountKey}`,
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isCustomer, accountKey, fetchAccountResource]);

  const openSignIn = useCallback((initialView: AuthView = 'sign-in', nextHref?: string) => {
    setAuthStart(initialView);
    setPendingHref(nextHref ?? null);
    setAuthOpen(true);
  }, []);

  useEffect(() => {
    function handlePopState() {
      const nextKey =
        window.location.pathname === '/catalog'
          ? '/catalog'
          : `${window.location.pathname}?${window.location.search.replace(/^\?/, '')}`;
      internalDepthRef.current = Math.max(0, internalDepthRef.current - 1);
      if (nextKey !== lastRouteKeyRef.current) {
        steppingBackRef.current = true;
      }
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const onRouteVisit = useCallback((routeKey: string) => {
    if (lastRouteKeyRef.current === null) {
      lastRouteKeyRef.current = routeKey;
      return;
    }
    if (lastRouteKeyRef.current !== routeKey) {
      lastRouteKeyRef.current = routeKey;
      if (steppingBackRef.current) {
        steppingBackRef.current = false;
      } else {
        internalDepthRef.current += 1;
      }
    }
  }, []);

  const goBack = useCallback(
    (fallbackHref: string) => {
      if (internalDepthRef.current > 0) {
        router.back();
      } else {
        router.push(fallbackHref);
      }
    },
    [router],
  );

  const refreshTestDrives = useCallback(() => {
    fetchAccountResource('test-drives', true);
  }, [fetchAccountResource]);

  const refreshAccountTab = useCallback(
    (tab: AccountTab) => {
      if (tab !== 'saved') fetchAccountResource(tab, false);
    },
    [fetchAccountResource],
  );

  const toggleSaved = useCallback(
    (id: string) => {
      if (!isCustomer) {
        openSignIn('sign-in');
        return;
      }
      const on = !savedIds.includes(id);
      savedSeqRef.current += 1;
      setActionErrorState({ key: accountKey, message: '' });
      setSavedAccount((prev) => {
        const current = prev.key === accountKey ? prev.ids : [];
        return {
          key: accountKey,
          ids: on
            ? current.includes(id)
              ? current
              : [...current, id]
            : current.filter((i) => i !== id),
          loaded: true,
          error: '',
        };
      });
      api.setSaved(id, on).catch((error: Error) => {
        setSavedAccount((prev) => {
          if (prev.key !== accountKey) return prev;
          return {
            ...prev,
            ids: on
              ? prev.ids.filter((i) => i !== id)
              : prev.ids.includes(id)
                ? prev.ids
                : [...prev.ids, id],
          };
        });
        setActionErrorState({ key: accountKey, message: error.message });
      });
    },
    [isCustomer, openSignIn, savedIds, accountKey],
  );

  const onInquiryCreated = useCallback(
    (item: Inquiry) => {
      inquiriesSeqRef.current += 1;
      setInquiriesAccount((prev) => {
        const current = prev.key === accountKey ? prev.items.filter((i) => !item.id || i.id !== item.id) : [];
        return {
          key: accountKey,
          items: [item, ...current].slice(0, 50),
          loaded: true,
          error: '',
        };
      });
    },
    [accountKey],
  );

  const onInquiryCancelled = useCallback(
    (id: string) => {
      inquiriesSeqRef.current += 1;
      setInquiriesAccount((prev) =>
        prev.key === accountKey
          ? { ...prev, items: prev.items.map((item) => (item.id === id ? { ...item, status: 'Cancelled' } : item)) }
          : prev,
      );
    },
    [accountKey],
  );

  const onTestDriveCancelled = useCallback(
    (id: string) => {
      testDrivesSeqRef.current += 1;
      setTestDrivesAccount((prev) =>
        prev.key === accountKey
          ? { ...prev, items: prev.items.map((drive) => (drive.id === id ? { ...drive, status: 'Cancelled' } : drive)) }
          : prev,
      );
    },
    [accountKey],
  );

  const onProfileSaved = useCallback(
    (saved: Profile) => {
      profileSeqRef.current += 1;
      setProfileAccount({
        key: accountKey,
        profile: saved,
        loaded: true,
        error: '',
      });
    },
    [accountKey],
  );

  const contextValue = useMemo<CustomerContextValue>(
    () => ({
      vehicles,
      vehiclesLoaded,
      vehicleLoadError,
      isCustomer,
      sessionChecked,
      customerEmail: email,
      savedIds,
      savedLoaded,
      savedLoadError,
      inquiries: inquiriesState.items,
      inquiriesLoaded: inquiriesState.loaded,
      inquiriesLoadError: inquiriesState.error,
      testDrives: testDrivesState.items,
      testDrivesLoaded: testDrivesState.loaded,
      testDrivesLoadError: testDrivesState.error,
      notices: noticesState.items,
      noticesLoaded: noticesState.loaded,
      noticesLoadError: noticesState.error,
      profile,
      profileLoaded,
      profileLoadError: identityError,
      openSignIn,
      goBack,
      toggleSaved,
      refreshTestDrives,
      refreshAccountTab,
      onInquiryCreated,
      onInquiryCancelled,
      onTestDriveCancelled,
      onProfileSaved,
    }),
    [
      vehicles,
      vehiclesLoaded,
      vehicleLoadError,
      isCustomer,
      sessionChecked,
      email,
      savedIds,
      savedLoaded,
      savedLoadError,
      inquiriesState.items,
      inquiriesState.loaded,
      inquiriesState.error,
      testDrivesState.items,
      testDrivesState.loaded,
      testDrivesState.error,
      noticesState.items,
      noticesState.loaded,
      noticesState.error,
      profile,
      profileLoaded,
      identityError,
      openSignIn,
      goBack,
      toggleSaved,
      refreshTestDrives,
      refreshAccountTab,
      onInquiryCreated,
      onInquiryCancelled,
      onTestDriveCancelled,
      onProfileSaved,
    ],
  );

  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();

  async function handleLogout() {
    setLogoutError('');
    try {
      await api.signOut();
      setEmail(null);
      const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
      if (currentPath === '/test-drive' || currentPath === '/account') {
        router.replace('/');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setLogoutError(`Logout could not be confirmed: ${message}`);
    }
  }

  if (authOpen) {
    return (
      <CustomerContext.Provider value={contextValue}>
        <AuthFlow
          key={authStart}
          initialView={authStart}
          onBack={() => {
            setAuthOpen(false);
            setPendingHref(null);
          }}
          onAuthenticated={(mail) => {
            setEmail(mail.trim().toLowerCase());
            setSessionChecked(true);
            setLogoutError('');
            setAuthOpen(false);
            if (pendingHref) {
              const target = pendingHref;
              setPendingHref(null);
              router.push(target);
            }
          }}
        />
      </CustomerContext.Provider>
    );
  }

  return (
    <CustomerContext.Provider value={contextValue}>
      <div className="customer-portal">
        <Suspense fallback={<div className="portal-header-wrap" />}>
          <PortalHeaderContent
            initials={isCustomer ? initials : ''}
            isCustomer={isCustomer}
            onSignIn={openSignIn}
            onLogout={() => void handleLogout()}
            onRouteVisit={onRouteVisit}
          />
        </Suspense>
        <main>
          {logoutError && (
            <div className="portal-page portal-inline-alert">
              <p className="auth-alert" role="alert">
                {logoutError}
              </p>
            </div>
          )}
          {isCustomer && identityError && (
            <div className="portal-page portal-inline-alert">
              <p className="auth-alert" role="alert">
                Could not load your account summary: {identityError}
              </p>
            </div>
          )}
          {actionError && (
            <div className="portal-page portal-inline-alert">
              <p className="auth-alert" role="alert">
                Could not update saved vehicle: {actionError}
              </p>
            </div>
          )}
          {children}
        </main>
        <PortalFooter
          isCustomer={isCustomer}
          onSignIn={openSignIn}
          onStaffPortal={adminUrl ? () => { window.location.href = adminUrl; } : undefined}
        />
      </div>
    </CustomerContext.Provider>
  );
}
