'use client';
/* eslint-disable @next/next/no-img-element -- vehicle photos use runtime-provided URLs */
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import grSupraShowroom from '../../public/images/gr-supra-showroom.jpg';
import { api, type Inquiry, type Notice, type PortalVehicle, type Profile, type TestDrive } from '../lib/api';
import { DEALERSHIP_NAME } from '../lib/config';
import {
  DEFAULT_PORTAL_ENTRY,
  getBackTargetLabel,
  jumpPortalHistory,
  type PortalHistory,
  PROTECTED_PORTAL_PAGES,
  pushPortalEntry,
  updateCurrentPortalEntry,
} from '../lib/portal-navigation.mjs';
import { findVehicleByModel } from '../lib/vehicle-mapper.mjs';
import {
  CtaPill,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconBell,
  IconBookmark,
  IconChevronDown,
  IconLogOut,
  IconPause,
  IconPlay,
  IconUser,
} from './Icons';
import {
  BackBreadcrumb,
  Bezel,
  type CustomerPage,
  formatVehiclePriceLabel,
  VehicleVisual,
} from './PortalShared';

export type { CustomerPage };

function TabLoadingFallback() {
  return (
    <div className="portal-page portal-loading-state" role="status">
      <Bezel coreClassName="portal-empty">
        <p>Loading Toyota view…</p>
      </Bezel>
    </div>
  );
}

const CatalogPage = dynamic(() => import('./CatalogPage').then((m) => m.CatalogPage), {
  loading: TabLoadingFallback,
});
const VehicleDetailsPage = dynamic(
  () => import('./VehicleDetailsPage').then((m) => m.VehicleDetailsPage),
  { loading: TabLoadingFallback },
);
const TestDrivePage = dynamic(() => import('./TestDrivePage').then((m) => m.TestDrivePage), {
  loading: TabLoadingFallback,
});
const AccountPage = dynamic(() => import('./AccountPage').then((m) => m.AccountPage), {
  loading: TabLoadingFallback,
});
const HelpPage = dynamic(() => import('./HelpPage').then((m) => m.HelpPage), {
  loading: TabLoadingFallback,
});

const portalNavigation: { id: CustomerPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'test-drive', label: 'Test Drive' },
  { id: 'test-drives', label: 'My Test Drives' },
  { id: 'inquiries', label: 'Inquiries & services' },
  { id: 'help', label: 'Help' },
];

function PortalLogo() {
  return (
    <div className="portal-logo">
      <span>T</span>
      <strong>TOYOTA</strong>
    </div>
  );
}

function PortalHeader({
  page,
  onNavigate,
  onSignIn,
  isCustomer,
  onLogout,
  initials,
}: {
  initials: string;
  page: CustomerPage;
  onNavigate: (page: CustomerPage) => void;
  onSignIn: () => void;
  isCustomer: boolean;
  onLogout: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountOpen) return;
    function handleOutside(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setAccountOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [menuOpen]);

  function navigateTo(nextPage: CustomerPage) {
    setMenuOpen(false);
    setAccountOpen(false);
    onNavigate(nextPage);
  }

  return (
    <>
      <div className="portal-header-wrap">
        <header className="portal-header">
          <button type="button" className="portal-brand-button" onClick={() => navigateTo('home')}>
            <PortalLogo />
            <small>Customer Portal</small>
          </button>

          <nav className="portal-nav-desktop" aria-label="Primary">
            {portalNavigation.map((item) => (
              <button
                key={item.id}
                type="button"
                className={page === item.id ? 'active' : ''}
                onClick={() => navigateTo(item.id)}
              >
                {item.label}
              </button>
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
                      <button type="button" role="menuitem" onClick={() => navigateTo('saved')}>
                        <IconBookmark />
                        <span>Saved vehicles</span>
                      </button>
                      <button type="button" role="menuitem" onClick={() => navigateTo('notifications')}>
                        <IconBell />
                        <span>Notifications</span>
                      </button>
                      <button type="button" role="menuitem" onClick={() => navigateTo('profile')}>
                        <IconUser />
                        <span>My account</span>
                      </button>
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
              <CtaPill className="header-signin-pill" onClick={onSignIn}>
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
              <button
                type="button"
                tabIndex={menuOpen ? 0 : -1}
                className={page === item.id ? 'active' : ''}
                onClick={() => navigateTo(item.id)}
              >
                <span>{item.label}</span>
                <IconArrowUpRight />
              </button>
            </div>
          ))}

          {isCustomer && (
            <>
              <div className="portal-drawer-divider" />
              {[
                { id: 'saved' as CustomerPage, label: 'Saved vehicles' },
                { id: 'notifications' as CustomerPage, label: 'Notifications' },
                { id: 'profile' as CustomerPage, label: 'My account' },
              ].map((item, idx) => (
                <div
                  key={item.id}
                  className="portal-drawer-item"
                  style={{ transitionDelay: menuOpen ? `${80 + (portalNavigation.length + idx) * 55}ms` : '0ms' }}
                >
                  <button
                    type="button"
                    tabIndex={menuOpen ? 0 : -1}
                    className={page === item.id ? 'active' : ''}
                    onClick={() => navigateTo(item.id)}
                  >
                    <span>{item.label}</span>
                    <IconArrowUpRight />
                  </button>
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
  onNavigate,
  onStaffPortal,
}: {
  onNavigate: (page: CustomerPage) => void;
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
  return (
    <footer className="portal-footer">
      <div className="portal-footer-inner">
        <div className="portal-footer-grid">
          <div className="portal-footer-brand">
            <PortalLogo />
            <p>Explore Toyota vehicles, compare specifications, and schedule personalized test drives with our dealership team.</p>
          </div>
          <div className="portal-footer-col">
            <strong>Explore</strong>
            <button type="button" onClick={() => onNavigate('vehicles')}>Vehicles</button>
            <button type="button" onClick={() => onNavigate('test-drive')}>Book a test drive</button>
            <button type="button" onClick={() => onNavigate('inquiries')}>Inquiries &amp; services</button>
          </div>
          <div className="portal-footer-col">
            <strong>Customer</strong>
            <button type="button" onClick={() => onNavigate('profile')}>My account</button>
            <button type="button" onClick={() => onNavigate('saved')}>Saved vehicles</button>
            <button type="button" onClick={() => onNavigate('help')}>Help & support</button>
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

function HomePage({
  onNavigate,
  vehicles,
  onSelect,
  onCategory,
  onScheduleSupra,
}: {
  onNavigate: (page: CustomerPage) => void;
  vehicles: PortalVehicle[];
  onSelect: (vehicle: PortalVehicle) => void;
  onCategory: (category: string) => void;
  onScheduleSupra: () => void;
}) {
  const [activeVehicleIndex, setActiveVehicleIndex] = useState(0);
  const [rotationPaused, setRotationPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeVehicle = vehicles[activeVehicleIndex] ?? vehicles[0];

  const categories = useMemo(
    () =>
      Array.from(new Set(vehicles.map((v) => v.category))).map((category) => ({
        name: category,
        count: vehicles.filter((v) => v.category === category).length,
      })),
    [vehicles],
  );

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (rotationPaused || reducedMotion || vehicles.length < 2) return;
    const interval = window.setInterval(() => {
      setActiveVehicleIndex((index) => (index + 1) % vehicles.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [activeVehicleIndex, reducedMotion, rotationPaused, vehicles.length]);

  useEffect(() => {
    if (vehicles.length < 2 || activeVehicleIndex === 0) return;
    const nextVehicle = vehicles[(activeVehicleIndex + 1) % vehicles.length];
    if (nextVehicle?.imageUrl) {
      const image = new window.Image();
      image.src = nextVehicle.imageUrl;
    }
  }, [activeVehicleIndex, vehicles]);

  function showVehicle(index: number) {
    setActiveVehicleIndex((index + vehicles.length) % vehicles.length);
  }

  return (
    <>
      <section className="portal-hero">
        <div className="portal-hero-copy">
          <h1>
            Find the Toyota that <em className="serif-accent">moves</em> you.
          </h1>
          <p>
            Explore our curated vehicle collection, inspect authentic specifications, and coordinate your test drive
            with our dealership concierge.
          </p>
          <div className="portal-hero-actions">
            <CtaPill onClick={() => onNavigate('vehicles')}>Explore vehicles</CtaPill>
            <CtaPill variant="secondary" onClick={() => onNavigate('test-drive')}>
              Book a test drive
            </CtaPill>
          </div>
        </div>

        <Bezel dark className="hero-stage-shell" coreClassName="hero-vehicle-shell">
          <div
            className={`hero-vehicle ${activeVehicle?.imageUrl ? 'has-image' : ''}`}
            role="group"
            aria-label="Featured Toyota vehicles"
          >
            <div className="hero-vehicle-top">
              <span className="hero-vehicle-brand">TOYOTA</span>
              {activeVehicle && (
                <span className="hero-vehicle-price">{formatVehiclePriceLabel(activeVehicle)}</span>
              )}
            </div>

            {activeVehicle?.imageUrl ? (
              <img
                key={activeVehicle.id}
                src={activeVehicle.imageUrl}
                alt={`Representative photo for Toyota ${activeVehicle.model}`}
                loading="eager"
                fetchPriority="high"
              />
            ) : (
              <div className="hero-fallback-emblem">
                <span>T</span>
              </div>
            )}

            <div className="hero-vehicle-caption">
              <div className="hero-vehicle-caption-meta">
                {activeVehicle && <small>{activeVehicle.category}</small>}
                <b key={activeVehicle?.id}>{activeVehicle?.model.toUpperCase() ?? 'LOADING LINEUP'}</b>
              </div>
              {vehicles.length > 1 && (
                <div className="hero-vehicle-controls">
                  <span>
                    {String(activeVehicleIndex + 1).padStart(2, '0')} /{' '}
                    {String(vehicles.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Show previous vehicle"
                    onClick={() => showVehicle(activeVehicleIndex - 1)}
                  >
                    <IconArrowLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Show next vehicle"
                    onClick={() => showVehicle(activeVehicleIndex + 1)}
                  >
                    <IconArrowRight />
                  </button>
                  <button
                    type="button"
                    aria-pressed={rotationPaused}
                    aria-label={rotationPaused ? 'Resume automatic vehicle rotation' : 'Pause automatic vehicle rotation'}
                    disabled={reducedMotion}
                    onClick={() => setRotationPaused((paused) => !paused)}
                  >
                    {rotationPaused ? <IconPlay /> : <IconPause />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </Bezel>
      </section>

      <section className="portal-section">
        <div className="portal-section-heading">
          <div>
            <h2>
              Explore <em className="serif-accent">featured</em> vehicles
            </h2>
          </div>
          <CtaPill variant="secondary" onClick={() => onNavigate('vehicles')}>
            View all vehicles
          </CtaPill>
        </div>

        <div className="featured-bento">
          {vehicles.slice(0, 3).map((vehicle, index) => (
            <Bezel
              key={vehicle.id}
              className={index === 0 ? 'featured-bento-lead' : 'featured-bento-side'}
              coreClassName="featured-card-core"
            >
              <VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} />
              <div className="featured-card-body">
                <div className="featured-card-meta">
                  <span className="featured-card-category">{vehicle.category}</span>
                  <span className="featured-card-price">{formatVehiclePriceLabel(vehicle)}</span>
                </div>
                <h3>Toyota {vehicle.model}</h3>
                <p>{vehicle.summary}</p>
                <CtaPill variant="secondary" onClick={() => onSelect(vehicle)}>
                  View details
                </CtaPill>
              </div>
            </Bezel>
          ))}
        </div>
      </section>

      <section className="category-section">
        <div className="category-section-inner">
          <div className="category-section-head">
            <h2>
              Explore by <em className="serif-accent">category</em>
            </h2>
            <p>Select a body style tailored to daily commutes, family journeys, or commercial utility.</p>
          </div>

          <div className="category-bento">
            {categories.map((category, index) => {
              const isTrailingPair = categories.length === 7 && index >= 5;
              return (
              <Bezel
                key={category.name}
                dark
                className={`category-tile-shell ${index < 2 || isTrailingPair ? 'is-wide' : ''}`}
              >
                <button
                  type="button"
                  className="category-tile-button"
                  onClick={() => onCategory(category.name)}
                >
                  <div className="category-tile-top">
                    <span className="category-tile-count">
                      {category.count} {category.count === 1 ? 'model' : 'models'}
                    </span>
                    <span className="category-tile-arrow" aria-hidden="true">
                      <IconArrowUpRight />
                    </span>
                  </div>
                  <div className="category-tile-bottom">
                    <strong>{category.name}</strong>
                    <span>Explore Toyota {category.name.toLowerCase()} models</span>
                  </div>
                </button>
              </Bezel>
              );
            })}
          </div>
        </div>
      </section>

      <section className="experience-section">
        <Bezel coreClassName="experience-banner">
          <div className="experience-art">
            <Image
              src={grSupraShowroom}
              alt="White Toyota GR Supra front view in a studio"
              fill
              sizes="(max-width: 900px) 100vw, 45vw"
              placeholder="blur"
            />
          </div>
          <div className="experience-copy">
            <h2>
              See it. Feel it. <em className="serif-accent">Drive</em> it.
            </h2>
            <p>
              Submit a test drive request in under a minute and coordinate your preferred time slot with our
              dealership team.
            </p>
            <CtaPill onClick={onScheduleSupra}>Schedule a test drive</CtaPill>
          </div>
        </Bezel>
      </section>
    </>
  );
}

type AccountListState<T> = {
  key: string;
  items: T[];
  loaded: boolean;
  error: string;
};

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
    });
}

export function CustomerPortal({
  initialVehicles = [],
  isCustomer,
  customerEmail = null,
  logoutError,
  history,
  onHistoryChange,
  onSignIn,
  onStaffPortal,
  onLogout,
}: {
  initialVehicles?: PortalVehicle[];
  isCustomer: boolean;
  customerEmail?: string | null;
  logoutError: string;
  history: PortalHistory;
  onHistoryChange: (nextHistory: PortalHistory, mode: 'push' | 'replace') => void;
  onSignIn: () => void;
  onStaffPortal?: () => void;
  onLogout: () => void | Promise<void>;
}) {
  const hasInitialVehicles = initialVehicles.length > 0;
  const accountKey = isCustomer ? (customerEmail ?? '__customer__') : '';
  const currentEntry = history.entries[history.index] ?? DEFAULT_PORTAL_ENTRY;
  const previousEntry = history.index > 0 ? history.entries[history.index - 1] : null;
  const page = currentEntry.page;
  const selectedId = currentEntry.selectedId;
  const selectedVariant = currentEntry.selectedVariant;
  const catalogCategory = currentEntry.catalogCategory;
  const inquiryVehicle = currentEntry.inquiryVehicle;
  const [bookingAttempt, setBookingAttempt] = useState(0);
  const [vehicles, setVehicles] = useState<PortalVehicle[]>(initialVehicles);
  const [vehiclesLoaded, setVehiclesLoaded] = useState(hasInitialVehicles);
  const [vehicleLoadError, setVehicleLoadError] = useState('');
  const selectedVehicle = selectedId ? vehicles.find((v) => v.id === selectedId) : vehicles[0];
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
  const inquiriesSeqRef = useRef(0);
  const testDrivesSeqRef = useRef(0);
  const noticesSeqRef = useRef(0);
  const savedSeqRef = useRef(0);
  const profileSeqRef = useRef(0);
  const vehiclesSeqRef = useRef(0);
  const hasVehiclesRef = useRef(hasInitialVehicles);
  const [actionErrorState, setActionErrorState] = useState<{ key: string; message: string }>({
    key: '',
    message: '',
  });
  const savedIds = isCustomer && savedAccount.key === accountKey ? savedAccount.ids : [];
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
          // Keep already-loaded vehicles on screen if background refresh fails.
          if (!hasVehiclesRef.current) setVehicleLoadError(error.message);
          setVehiclesLoaded(true);
        });
    };
    if (api.live || !hasInitialVehicles) refreshVehicles();
    const unsubscribe = api.subscribeTableChanges(['vehicles'], refreshVehicles, 'public-vehicles');
    return () => {
      active = false;
      unsubscribe();
    };
  }, [hasInitialVehicles, accountKey]);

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

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    const isActive = () => active;
    const refreshInquiries = () =>
      syncAccountList(api.listInquiries, accountKey, ++inquiriesSeqRef.current, inquiriesSeqRef, isActive, setInquiriesAccount);
    const refreshTestDrives = () =>
      syncAccountList(api.listTestDrives, accountKey, ++testDrivesSeqRef.current, testDrivesSeqRef, isActive, setTestDrivesAccount);
    const refreshNotices = () =>
      syncAccountList(api.listNotifications, accountKey, ++noticesSeqRef.current, noticesSeqRef, isActive, setNoticesAccount);

    refreshInquiries();
    refreshTestDrives();
    refreshNotices();

    const unsubscribe = api.subscribeTableChanges(
      ['inquiries_services', 'test_drives', 'notifications'],
      (table) => {
        if (table === 'inquiries_services') refreshInquiries();
        else if (table === 'test_drives') refreshTestDrives();
        else if (table === 'notifications') refreshNotices();
      },
      `customer-live-${accountKey}`,
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isCustomer, accountKey]);

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    if (page === 'inquiries') {
      syncAccountList(api.listInquiries, accountKey, ++inquiriesSeqRef.current, inquiriesSeqRef, () => active, setInquiriesAccount);
    } else if (page === 'test-drives') {
      syncAccountList(api.listTestDrives, accountKey, ++testDrivesSeqRef.current, testDrivesSeqRef, () => active, setTestDrivesAccount);
    } else if (page === 'notifications') {
      syncAccountList(api.listNotifications, accountKey, ++noticesSeqRef.current, noticesSeqRef, () => active, setNoticesAccount);
    } else if (page === 'profile') {
      syncProfileState(accountKey, ++profileSeqRef.current, profileSeqRef, () => active, setProfileAccount);
    }
    return () => {
      active = false;
    };
  }, [isCustomer, accountKey, page]);

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    syncProfileState(accountKey, ++profileSeqRef.current, profileSeqRef, () => active, setProfileAccount);
    return () => {
      active = false;
    };
  }, [isCustomer, accountKey]);

  function navigatePortal(patch: Partial<typeof currentEntry>, mode: 'push' | 'replace' = 'push') {
    const nextHistory =
      mode === 'replace'
        ? updateCurrentPortalEntry(history, patch)
        : pushPortalEntry(history, { ...currentEntry, ...patch });
    if (nextHistory !== history) {
      onHistoryChange(nextHistory, mode);
    }
  }

  function handlePortalBack(fallbackPage: CustomerPage = 'vehicles') {
    if (history.index > 0) {
      const state = typeof window !== 'undefined' ? (window.history.state as { portalNavIndex?: number } | null) : null;
      if (state && typeof state.portalNavIndex === 'number' && state.portalNavIndex > 0) {
        window.history.back();
        return;
      }
      const stepped = jumpPortalHistory(history, history.index - 1);
      if (stepped !== history) {
        onHistoryChange(stepped, 'replace');
        return;
      }
    }
    navigatePortal({ page: fallbackPage, inquiryVehicle: '' });
  }

  function protectedNavigate(nextPage: CustomerPage) {
    if (PROTECTED_PORTAL_PAGES.includes(nextPage) && !isCustomer) onSignIn();
    else {
      if (nextPage === 'test-drive') setBookingAttempt((n) => n + 1);
      navigatePortal({
        page: nextPage,
        catalogCategory: nextPage === 'vehicles' ? 'All' : catalogCategory,
        inquiryVehicle: nextPage === 'inquiries' ? '' : inquiryVehicle,
      });
    }
  }

  function chooseVehicle(vehicle: PortalVehicle, nextPage: CustomerPage) {
    const nextVariant = vehicle.variants[0] ?? '';
    if (nextPage === 'test-drive' && !isCustomer) {
      onSignIn();
      return;
    }
    if (nextPage === 'test-drive') setBookingAttempt((n) => n + 1);
    navigatePortal({
      page: nextPage,
      selectedId: vehicle.id,
      selectedVariant: nextVariant,
    });
  }

  function toggleSaved(id: string) {
    if (!isCustomer) {
      onSignIn();
      return;
    }
    const on = !savedIds.includes(id);
    savedSeqRef.current += 1;
    setActionErrorState({ key: accountKey, message: '' });
    setSavedAccount((prev) => {
      const current = prev.key === accountKey ? prev.ids : [];
      return {
        key: accountKey,
        ids: on ? [...current, id] : current.filter((i) => i !== id),
        loaded: true,
        error: '',
      };
    });
    api.setSaved(id, on).catch((error: Error) => {
      setSavedAccount((prev) => {
        if (prev.key !== accountKey) return prev;
        return {
          ...prev,
          ids: on ? prev.ids.filter((i) => i !== id) : [...prev.ids, id],
        };
      });
      setActionErrorState({ key: accountKey, message: error.message });
    });
  }

  let content: React.ReactNode;
  const vehiclePages: CustomerPage[] = ['vehicles', 'details', 'test-drive', 'saved'];
  if (vehicleLoadError && vehiclePages.includes(page)) {
    content = (
      <div className="portal-page" role="alert">
        Could not load vehicle data: {vehicleLoadError}
      </div>
    );
  } else if (!vehiclesLoaded && vehiclePages.includes(page)) {
    content = (
      <div className="portal-page portal-loading-state" role="status">
        <Bezel coreClassName="portal-empty">
          <p>Loading Toyota vehicles…</p>
        </Bezel>
      </div>
    );
  } else if (page === 'vehicles') {
    content = (
      <CatalogPage
        key={catalogCategory}
        initialCategory={catalogCategory}
        vehicles={vehicles}
        savedIds={savedIds}
        onSave={toggleSaved}
        onCategoryChange={(nextCategory) => navigatePortal({ catalogCategory: nextCategory }, 'replace')}
        onSelect={(vehicle) => chooseVehicle(vehicle, 'details')}
        onTestDrive={(vehicle) => chooseVehicle(vehicle, 'test-drive')}
      />
    );
  } else if (page === 'details' || page === 'test-drive') {
    if (!selectedVehicle) {
      const removedFromCatalog = vehicles.length > 0 && Boolean(selectedId);
      content = (
        <div className="portal-page">
          <Bezel coreClassName="portal-empty">
            <h3>{removedFromCatalog ? 'This vehicle is no longer available' : 'No vehicles available'}</h3>
            <p>
              {removedFromCatalog
                ? 'Choose another published Toyota model from the vehicle catalog.'
                : 'There are no published vehicles available for viewing or test drives right now.'}
            </p>
            <CtaPill onClick={() => protectedNavigate(removedFromCatalog ? 'vehicles' : 'home')}>
              {removedFromCatalog ? 'Back to vehicles' : 'Back to home'}
            </CtaPill>
          </Bezel>
        </div>
      );
    } else if (page === 'details') {
      const detailsBackLabel = previousEntry ? getBackTargetLabel(previousEntry, vehicles) : 'Vehicles';
      content = (
        <VehicleDetailsPage
          vehicle={selectedVehicle}
          selectedVariant={selectedVariant}
          onSelectVariant={(variant) => navigatePortal({ selectedVariant: variant }, 'replace')}
          saved={savedIds.includes(selectedVehicle.id)}
          onSave={() => toggleSaved(selectedVehicle.id)}
          onTestDrive={() => protectedNavigate('test-drive')}
          onInquiry={() => {
            if (!isCustomer) {
              onSignIn();
              return;
            }
            navigatePortal({
              page: 'inquiries',
              inquiryVehicle: `Toyota ${selectedVehicle.model}`,
            });
          }}
          backLabel={detailsBackLabel}
          onBack={() => handlePortalBack('vehicles')}
        />
      );
    } else if (!isCustomer) {
      const gateBackLabel = previousEntry ? getBackTargetLabel(previousEntry, vehicles) : 'Vehicles';
      content = (
        <div className="portal-page">
          <BackBreadcrumb label={`Back to ${gateBackLabel}`} onClick={() => handlePortalBack('vehicles')} />
          <Bezel coreClassName="portal-empty">
            <h3>Customer sign in required</h3>
            <p>Sign in to your Toyota customer account to schedule a test drive.</p>
            <CtaPill onClick={onSignIn}>Customer sign in</CtaPill>
          </Bezel>
        </div>
      );
    } else {
      const testDriveBackLabel = previousEntry ? getBackTargetLabel(previousEntry, vehicles) : 'Vehicles';
      content = (
        <TestDrivePage
          key={`${selectedVehicle.id}-${bookingAttempt}`}
          vehicle={selectedVehicle}
          initialVariant={selectedVariant}
          isCustomer={isCustomer}
          backLabel={testDriveBackLabel}
          onBack={() => handlePortalBack('vehicles')}
          onComplete={() => {
            syncAccountList(
              api.listTestDrives,
              accountKey,
              ++testDrivesSeqRef.current,
              testDrivesSeqRef,
              () => true,
              setTestDrivesAccount,
            );
            navigatePortal({ page: 'test-drives', inquiryVehicle: '' }, 'replace');
          }}
        />
      );
    }
  } else if (isCustomer && ['test-drives', 'inquiries', 'saved', 'notifications', 'profile'].includes(page)) {
    let accountBackLabel: string | undefined;
    let accountOnBack: (() => void) | undefined;
    if (page === 'saved' || page === 'notifications' || page === 'profile') {
      accountBackLabel = previousEntry
        ? getBackTargetLabel(previousEntry, vehicles)
        : page === 'profile'
          ? 'Home'
          : 'My account';
      accountOnBack = () => handlePortalBack(page === 'profile' ? 'home' : 'profile');
    } else if (page === 'test-drives' && previousEntry?.page === 'profile') {
      accountBackLabel = 'My account';
      accountOnBack = () => handlePortalBack('profile');
    } else if (page === 'inquiries' && previousEntry?.page === 'details' && inquiryVehicle) {
      accountBackLabel = getBackTargetLabel(previousEntry, vehicles);
      accountOnBack = () => handlePortalBack('details');
    }
    content = (
      <AccountPage
        key={`${accountKey}-${page}`}
        vehicles={vehicles}
        page={page}
        backLabel={accountBackLabel}
        onBack={accountOnBack}
        onNavigate={protectedNavigate}
        onChoose={chooseVehicle}
        savedIds={savedIds}
        onRemoveSaved={toggleSaved}
        savedLoadError={savedLoadError}
        savedLoading={!savedLoaded}
        inquiries={inquiriesState.items}
        inquiriesLoaded={inquiriesState.loaded}
        inquiriesLoadError={inquiriesState.error}
        testDrives={testDrivesState.items}
        testDrivesLoaded={testDrivesState.loaded}
        testDrivesLoadError={testDrivesState.error}
        notices={noticesState.items}
        noticesLoaded={noticesState.loaded}
        noticesLoadError={noticesState.error}
        profile={profile}
        profileLoaded={profileLoaded}
        profileLoadError={identityError}
        onInquiryCreated={(item) => {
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
        }}
        onInquiryCancelled={(id) => {
          inquiriesSeqRef.current += 1;
          setInquiriesAccount((prev) =>
            prev.key === accountKey
              ? { ...prev, items: prev.items.map((item) => (item.id === id ? { ...item, status: 'Cancelled' } : item)) }
              : prev,
          );
        }}
        onTestDriveCancelled={(id) => {
          testDrivesSeqRef.current += 1;
          setTestDrivesAccount((prev) =>
            prev.key === accountKey
              ? { ...prev, items: prev.items.map((drive) => (drive.id === id ? { ...drive, status: 'Cancelled' } : drive)) }
              : prev,
          );
        }}
        initialInquiryVehicle={inquiryVehicle}
        onProfileSaved={(saved) => {
          profileSeqRef.current += 1;
          setProfileAccount({
            key: accountKey,
            profile: saved,
            loaded: true,
            error: '',
          });
        }}
      />
    );
  } else if (page === 'help') {
    content = <HelpPage />;
  } else {
    content = (
      <HomePage
        onNavigate={protectedNavigate}
        vehicles={vehicles}
        onSelect={(vehicle) => chooseVehicle(vehicle, 'details')}
        onCategory={(category) => navigatePortal({ page: 'vehicles', catalogCategory: category })}
        onScheduleSupra={() => {
          const supra = findVehicleByModel(vehicles, 'GR Supra');
          if (supra) chooseVehicle(supra, 'test-drive');
          else protectedNavigate('test-drive');
        }}
      />
    );
  }

  return (
    <div className="customer-portal">
      <PortalHeader
        initials={isCustomer ? initials : ''}
        page={page}
        onNavigate={protectedNavigate}
        onSignIn={onSignIn}
        isCustomer={isCustomer}
        onLogout={onLogout}
      />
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
        {content}
      </main>
      <PortalFooter onNavigate={protectedNavigate} onStaffPortal={onStaffPortal} />
    </div>
  );
}
