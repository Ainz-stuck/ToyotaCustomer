'use client';
/* eslint-disable @next/next/no-img-element -- vehicle photos use runtime-provided URLs */
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import Script from 'next/script';
import { api, type PortalVehicle, type Profile, type Inquiry, type Notice, type TestDrive } from '../lib/api';
import { DEALERSHIP_NAME, TEST_DRIVE_SLOTS } from '../lib/config';
import { formatPrice } from '../lib/format-price.mjs';
import { todayInManila } from '../lib/test-drive-validation.mjs';
import {
  CtaPill,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconBell,
  IconBookmark,
  IconCalendar,
  IconCar,
  IconCheck,
  IconChevronDown,
  IconHeart,
  IconLogOut,
  IconMinus,
  IconPause,
  IconPlay,
  IconPlus,
  IconSearch,
  IconUser,
} from './Icons';

export type CustomerPage =
  | 'home'
  | 'vehicles'
  | 'details'
  | 'test-drive'
  | 'test-drives'
  | 'inquiries'
  | 'saved'
  | 'notifications'
  | 'profile'
  | 'help';

type CatalogSort = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

const catalogSources = {
  zigwheels: { label: 'Zigwheels Philippines', url: 'https://www.zigwheels.ph/new-cars/toyota' },
  toyota: { label: 'Toyota Philippines', url: 'https://toyota.com.ph/hilux-fleet' },
} as const;

const portalNavigation: { id: CustomerPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'test-drive', label: 'Test Drive' },
  { id: 'test-drives', label: 'My Test Drives' },
  { id: 'inquiries', label: 'My Inquiries' },
  { id: 'help', label: 'Help' },
];

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback': () => void;
          'error-callback': () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

function Bezel({
  children,
  dark = false,
  className = '',
  coreClassName = '',
}: {
  children: ReactNode;
  dark?: boolean;
  className?: string;
  coreClassName?: string;
}) {
  return (
    <div className={`${dark ? 'bezel-shell-dark' : 'bezel-shell'} ${className}`}>
      <div className={`${dark ? 'bezel-core-dark' : 'bezel-core'} ${coreClassName}`}>{children}</div>
    </div>
  );
}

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
            <button type="button" onClick={() => onNavigate('inquiries')}>Submit an inquiry</button>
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

function VehicleVisual({
  model,
  imageUrl,
  compact = false,
  eager = false,
}: {
  model: string;
  imageUrl?: string | null;
  compact?: boolean;
  eager?: boolean;
}) {
  if (imageUrl) {
    return (
      <div className={`vehicle-visual has-image ${compact ? 'compact' : ''}`}>
        <img
          src={imageUrl}
          alt={`Representative photo for Toyota ${model}`}
          loading={eager ? 'eager' : 'lazy'}
        />
      </div>
    );
  }
  return (
    <div className={`vehicle-visual ${compact ? 'compact' : ''}`}>
      <span className="vehicle-silhouette">T</span>
      <small>Toyota {model}</small>
    </div>
  );
}

function StatusPill({ children }: { children: ReactNode }) {
  return (
    <span className={`portal-status ${String(children).toLowerCase().replaceAll(' ', '-')}`}>
      {children}
    </span>
  );
}

function formatVehiclePriceLabel(vehicle: PortalVehicle) {
  if (vehicle.price === null && vehicle.catalogSource) return 'Price not announced';
  return `${vehicle.catalogSource && vehicle.price !== null ? 'From ' : ''}${formatPrice(vehicle.price)}`;
}

function VehicleCard({
  vehicle,
  saved,
  onSave,
  onDetails,
  onTestDrive,
}: {
  vehicle: PortalVehicle;
  saved: boolean;
  onSave: () => void;
  onDetails: () => void;
  onTestDrive: () => void;
}) {
  return (
    <article>
      <Bezel coreClassName="vehicle-card-core">
        <VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} />
        <button
          type="button"
          className={`save-button ${saved ? 'saved' : ''}`}
          onClick={onSave}
          aria-label={saved ? 'Remove saved vehicle' : 'Save vehicle'}
        >
          <IconHeart filled={saved} />
        </button>

        <div className="vehicle-card-content">
          <p className="eyebrow">{vehicle.category}</p>
          <h3>Toyota {vehicle.model}</h3>
          <p className="vehicle-card-price">{formatVehiclePriceLabel(vehicle)}</p>
          {vehicle.catalogSource && <small className="vehicle-reference">Provisional reference price</small>}
          {vehicle.specSource && !vehicle.catalogSource && (
            <small className="vehicle-reference">Reference specifications</small>
          )}
          {vehicle.year && <span className="vehicle-year-note">Model Year {vehicle.year}</span>}

          <div className="vehicle-card-facts">
            {vehicle.seats && vehicle.seats !== '-' && (
              <span>
                <strong>{vehicle.seats}</strong> Seats
              </span>
            )}
            {vehicle.year && (
              <span>
                <strong>{vehicle.year}</strong> Model year
              </span>
            )}
            <span>
              <strong>{vehicle.variants.length || '—'}</strong>{' '}
              {vehicle.variants.length === 1 ? 'Variant' : 'Variants'}
            </span>
          </div>

          <StatusPill>{vehicle.availability}</StatusPill>

          <div className="vehicle-card-actions">
            <button type="button" className="secondary-button" onClick={onDetails}>
              View details
            </button>
            <button type="button" className="primary-button" onClick={onTestDrive}>
              Test drive
            </button>
          </div>
        </div>
      </Bezel>
    </article>
  );
}

function HomePage({
  onNavigate,
  vehicles,
  onSelect,
  onCategory,
}: {
  onNavigate: (page: CustomerPage) => void;
  vehicles: PortalVehicle[];
  onSelect: (vehicle: PortalVehicle) => void;
  onCategory: (category: string) => void;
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
    if (vehicles.length < 2) return;
    const nextVehicle = vehicles[(activeVehicleIndex + 1) % vehicles.length];
    if (nextVehicle?.imageUrl) {
      const image = new Image();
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
              <VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} eager />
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
            <img
              src="/images/gr-supra-showroom.jpg"
              alt="Red Toyota GR Supra parked in an industrial showroom studio"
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
            <CtaPill onClick={() => onNavigate('test-drive')}>Schedule a test drive</CtaPill>
          </div>
        </Bezel>
      </section>
    </>
  );
}

function CatalogPage({
  vehicles,
  initialCategory,
  savedIds,
  onSave,
  onSelect,
  onTestDrive,
}: {
  initialCategory: string;
  vehicles: PortalVehicle[];
  savedIds: string[];
  onSave: (id: string) => void;
  onSelect: (vehicle: PortalVehicle) => void;
  onTestDrive: (vehicle: PortalVehicle) => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<CatalogSort>('featured');

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of vehicles) counts.set(v.category, (counts.get(v.category) ?? 0) + 1);
    return Array.from(counts.entries());
  }, [vehicles]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = vehicles.filter(
      (vehicle) =>
        (category === 'All' || vehicle.category === category) &&
        (vehicle.model.toLowerCase().includes(q) || vehicle.summary.toLowerCase().includes(q)),
    );
    if (sort === 'featured') return filtered;
    return [...filtered].sort((a, b) => {
      if (sort === 'name-asc') return a.model.localeCompare(b.model);
      if (sort === 'price-asc') return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      return (b.price ?? -1) - (a.price ?? -1);
    });
  }, [vehicles, query, category, sort]);

  return (
    <div className="portal-page">
      <section className="portal-page-heading">
        <h1>
          Explore our <em className="serif-accent">vehicles</em>
        </h1>
        <span>Browse the complete lineup, filter by body style, and compare reference pricing.</span>
      </section>

      <Bezel coreClassName="catalog-toolbar-core">
        <div className="catalog-toolbar-top">
          <label className="catalog-search-field">
            <span>Search vehicles</span>
            <div className="catalog-search-box">
              <IconSearch />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by model or drivetrain..."
              />
            </div>
          </label>
          <label className="catalog-sort-field">
            <span>Sort lineup</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as CatalogSort)}>
              <option value="featured">Featured order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Model: A–Z</option>
            </select>
          </label>
        </div>

        <div className="catalog-pills" role="group" aria-label="Filter by vehicle category">
          <button
            type="button"
            className={`catalog-pill ${category === 'All' ? 'active' : ''}`}
            onClick={() => setCategory('All')}
          >
            All ({vehicles.length})
          </button>
          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              className={`catalog-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat} ({count})
            </button>
          ))}
        </div>
      </Bezel>

      <div className="catalog-meta">
        <strong>
          {shown.length} {shown.length === 1 ? 'vehicle' : 'vehicles'}
        </strong>
        <span>Active category: {category}</span>
      </div>

      {shown.length > 0 ? (
        <div className="catalog-grid">
          {shown.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              saved={savedIds.includes(vehicle.id)}
              onSave={() => onSave(vehicle.id)}
              onDetails={() => onSelect(vehicle)}
              onTestDrive={() => onTestDrive(vehicle)}
            />
          ))}
        </div>
      ) : (
        <Bezel coreClassName="portal-empty">
          <h3>No vehicles match your search</h3>
          <p>Try clearing the search query or switching back to all vehicle categories.</p>
          <CtaPill
            variant="secondary"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
          >
            Reset filters
          </CtaPill>
        </Bezel>
      )}
    </div>
  );
}

function VehicleDetailsPage({
  vehicle,
  selectedVariant,
  onSelectVariant,
  saved,
  onSave,
  onTestDrive,
  onInquiry,
  onBack,
}: {
  vehicle: PortalVehicle;
  selectedVariant: string;
  onSelectVariant: (variant: string) => void;
  saved: boolean;
  onSave: () => void;
  onTestDrive: () => void;
  onInquiry: () => void;
  onBack: () => void;
}) {
  const specSource = vehicle.specSource ? catalogSources[vehicle.specSource] : null;
  const activeVariant =
    selectedVariant && vehicle.variants.includes(selectedVariant)
      ? selectedVariant
      : vehicle.variants[0] ?? '';
  const activeVariantObj = vehicle.variantDetails.find((v) => v.name === activeVariant) ?? null;
  const tnoSlug = vehicle.model.trim().toLowerCase().replace(/\s+/g, '-');
  const displayedPrice = activeVariantObj?.price ?? vehicle.price;
  const formattedPrice =
    displayedPrice === null && vehicle.catalogSource
      ? 'Price not announced'
      : `${vehicle.catalogSource && displayedPrice !== null && !activeVariantObj?.price ? 'From ' : ''}${formatPrice(displayedPrice)}`;

  return (
    <div className="portal-page">
      <button type="button" className="breadcrumb-button" onClick={onBack}>
        <IconArrowLeft />
        <span>Back to Vehicles / Toyota {vehicle.model}</span>
      </button>

      <section className="detail-hero">
        <Bezel className="detail-hero-bezel" coreClassName="detail-visual-core">
          <VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} eager />
          <div className="detail-visual-caption">
            <span>Toyota {vehicle.model}</span>
            <small>{activeVariant || vehicle.category}</small>
          </div>
        </Bezel>

        <Bezel className="detail-hero-bezel" coreClassName="detail-summary-core">
          <p className="eyebrow">{vehicle.category}</p>
          <h1>Toyota {vehicle.model}</h1>
          {vehicle.year && <span className="detail-year-label">Model Year {vehicle.year}</span>}
          <StatusPill>{vehicle.availability}</StatusPill>

          <div className="detail-price">
            <small>
              {activeVariantObj?.price != null
                ? `${activeVariantObj.name} MSRP (reference)`
                : vehicle.catalogSource
                  ? vehicle.price === null
                    ? 'Reference listing'
                    : 'Indicative starting price (reference)'
                  : 'Dealership display price'}
            </small>
            <strong>{formattedPrice}</strong>
            {activeVariantObj && (activeVariantObj.engine || activeVariantObj.transmission) && (
              <div className="detail-active-powertrain">
                {activeVariantObj.engine && <span><strong>Engine:</strong> {activeVariantObj.engine}</span>}
                {activeVariantObj.transmission && <span><strong>Transmission:</strong> {activeVariantObj.transmission}</span>}
              </div>
            )}
            <span>
              {vehicle.catalogSource
                ? 'Reference price checked Dec 2, 2026; verify with the dealership.'
                : 'Final pricing and availability are subject to confirmation.'}
            </span>
            {vehicle.variantDetails.length > 0 && (
              <a
                href={`https://www.toyotanegrosoccidental.com.ph/vehicles/${tnoSlug}`}
                target="_blank"
                rel="noreferrer"
              >
                Variant lineup: Toyota Negros Occidental
                <IconArrowUpRight />
              </a>
            )}
            {vehicle.catalogSource ? (
              <>
                <a href={catalogSources[vehicle.catalogSource].url} target="_blank" rel="noreferrer">
                  Price source: {catalogSources[vehicle.catalogSource].label}
                  <IconArrowUpRight />
                </a>
                <a href="https://toyota.com.ph/price-list" target="_blank" rel="noreferrer">
                  Verify against Toyota Philippines price list
                  <IconArrowUpRight />
                </a>
              </>
            ) : (
              <a href="https://toyota.com.ph/price-list" target="_blank" rel="noreferrer">
                View Toyota Philippines price list
                <IconArrowUpRight />
              </a>
            )}
          </div>

          {vehicle.variants.length > 0 && (
            <div className="detail-variant-picker">
              <span>Select preferred variant</span>
              <div className="detail-variant-pills" role="group" aria-label="Vehicle variants">
                {vehicle.variants.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    className={`catalog-pill ${activeVariant === variant ? 'active' : ''}`}
                    onClick={() => onSelectVariant(variant)}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="detail-action-stack">
            <CtaPill onClick={onTestDrive}>Schedule a test drive</CtaPill>
            <button type="button" className="secondary-button" onClick={onInquiry}>
              Inquire about this vehicle
            </button>
            <button type="button" className="save-detail" onClick={onSave}>
              <IconHeart filled={saved} />
              <span>{saved ? 'Saved to your shortlist' : 'Save vehicle'}</span>
            </button>
          </div>
        </Bezel>
      </section>

      <section className="detail-content">
        <Bezel className="detail-card-band" coreClassName="detail-card-core">
          <div className="detail-overview-specs">
            <article className="detail-overview-col">
              <h2>Vehicle overview</h2>
              <p>
                {vehicle.summary || `Explore the Toyota ${vehicle.model} through our dealership’s vehicle catalog.`}{' '}
                Final pricing and availability are confirmed by our dealership team.
              </p>
              {specSource && (
                <p className="detail-spec-source">
                  Reference specifications checked Dec 2, 2026. Source:{' '}
                  <a href={specSource.url} target="_blank" rel="noreferrer">
                    {specSource.label}
                  </a>
                </p>
              )}
            </article>

            <article className="detail-specs-col">
              <h2>Technical specifications</h2>
              <dl className="detail-spec-ledger">
                <div>
                  <dt>Brand</dt>
                  <dd>Toyota</dd>
                </div>
                <div>
                  <dt>Model</dt>
                  <dd>{vehicle.model}</dd>
                </div>
                {vehicle.year && (
                  <div>
                    <dt>Model year</dt>
                    <dd>{vehicle.year}</dd>
                  </div>
                )}
                <div>
                  <dt>Category</dt>
                  <dd>{vehicle.category}</dd>
                </div>
                {vehicle.seats && vehicle.seats !== '-' && (
                  <div>
                    <dt>Seating capacity</dt>
                    <dd>{vehicle.seats}</dd>
                  </div>
                )}
                {activeVariant && (
                  <div>
                    <dt>Selected variant</dt>
                    <dd>{activeVariant}</dd>
                  </div>
                )}
                {activeVariantObj?.transmission && (
                  <div>
                    <dt>Transmission</dt>
                    <dd>{activeVariantObj.transmission}</dd>
                  </div>
                )}
                {activeVariantObj?.engine && (
                  <div className="is-wide">
                    <dt>Engine</dt>
                    <dd>{activeVariantObj.engine}</dd>
                  </div>
                )}
              </dl>
            </article>
          </div>
        </Bezel>

        {vehicle.variants.length > 0 && (
          <Bezel className="detail-card-variants" coreClassName="detail-card-core">
            <article>
              <div className="detail-variants-head">
                <div>
                  <h2>Available variants ({vehicle.variants.length})</h2>
                </div>
                <span>Select a variant to update pricing and pre-fill your test drive.</span>
              </div>
              <div className="variant-cards-grid">
                {(vehicle.variantDetails.length > 0
                  ? vehicle.variantDetails
                  : vehicle.variants.map((name) => ({ name, price: vehicle.price, engine: null, transmission: null }))
                ).map((variant) => {
                  const isSelected = activeVariant === variant.name;
                  return (
                    <div key={variant.name} className={`variant-bezel-shell ${isSelected ? 'is-active' : ''}`}>
                      <button
                        type="button"
                        className="variant-bezel-core"
                        aria-pressed={isSelected}
                          onClick={() => onSelectVariant(variant.name)}
                        >
                          <div className="variant-bezel-top">
                            <strong>{variant.name}</strong>
                            <span className="variant-bezel-badge" aria-hidden="true">
                              {isSelected ? <IconCheck /> : <IconArrowUpRight />}
                            </span>
                          </div>
                          <div className="variant-bezel-price">
                            {variant.price !== null ? formatPrice(variant.price) : 'Price on request'}
                            {variant.price !== null && <small>MSRP</small>}
                          </div>
                          {(variant.engine || variant.transmission) && (
                            <div className="variant-bezel-specs">
                              {variant.engine && (
                                <span>
                                  <b>Engine</b>
                                  {variant.engine}
                                </span>
                              )}
                              {variant.transmission && (
                                <span>
                                  <b>Transmission</b>
                                  {variant.transmission}
                                </span>
                              )}
                            </div>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            </Bezel>
          )}
      </section>
    </div>
  );
}

function TurnstileWidget({ onToken, resetSignal }: { onToken: (token: string) => void; resetSignal: number }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const [scriptReady, setScriptReady] = useState(false);
  const [widgetError, setWidgetError] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey || !scriptReady || !container.current || !window.turnstile) return;
    const id = window.turnstile.render(container.current, {
      sitekey: siteKey,
      callback: (token) => {
        setWidgetError('');
        onToken(token);
      },
      'expired-callback': () => {
        onToken('');
        setWidgetError('Verification expired. Complete the check again.');
      },
      'error-callback': () => {
        onToken('');
        setWidgetError('Could not complete verification. Please try again.');
      },
    });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = null;
    };
  }, [onToken, scriptReady, siteKey]);

  useEffect(() => {
    if (resetSignal > 0 && widgetId.current) {
      window.turnstile?.reset(widgetId.current);
      onToken('');
    }
  }, [onToken, resetSignal]);

  if (!siteKey) return <p className="auth-alert" role="alert">Test-drive verification is not configured.</p>;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setWidgetError('Could not load verification. Refresh the page and try again.')}
      />
      <div ref={container} aria-label="Complete the security check" />
      {widgetError && (
        <p className="auth-alert" role="alert">
          {widgetError}
        </p>
      )}
    </>
  );
}

function BookingSection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <Bezel coreClassName="booking-section-core">
      <section>
        <div className="booking-title">
          <span>{number}</span>
          <h2>{title}</h2>
        </div>
        {children}
      </section>
    </Bezel>
  );
}

function TestDrivePage({
  vehicle,
  initialVariant,
  isCustomer,
  onComplete,
}: {
  vehicle: PortalVehicle;
  initialVariant: string;
  isCustomer: boolean;
  onComplete: () => void;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const preferredDateInput = useRef<HTMLInputElement>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const variantChoices = useMemo(() => [...vehicle.variants, 'Not sure yet'], [vehicle.variants]);
  const defaultVariant =
    initialVariant && variantChoices.includes(initialVariant) ? initialVariant : variantChoices[0];

  useEffect(() => {
    if (preferredDateInput.current) preferredDateInput.current.min = todayInManila();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (api.live && !captchaToken) {
      setError('Complete the security check before submitting.');
      return;
    }
    const d = new FormData(event.currentTarget);
    setError('');
    setSubmitting(true);
    try {
      await api.submitTestDrive(
        {
          vehicle,
          variant: String(d.get('variant')),
          date: String(d.get('date')),
          time: String(d.get('time')),
          firstName: String(d.get('firstName')),
          lastName: String(d.get('lastName')),
          email: String(d.get('email')),
          phone: String(d.get('phone')),
        },
        captchaToken,
      );
      setSubmitted(true);
    } catch (e) {
      setError((e as Error).message);
      setCaptchaToken('');
      setCaptchaReset((reset) => reset + 1);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="portal-page portal-confirmation">
        <Bezel coreClassName="portal-confirmation-core">
          <span className="portal-confirmation-icon" aria-hidden="true">
            <IconCheck />
          </span>
          <p className="eyebrow">Request received</p>
          <h1>Your test drive is being reviewed</h1>
          <p>Our dealership team will confirm your requested schedule shortly.</p>
          <CtaPill onClick={onComplete}>
            {isCustomer ? 'View my test drives' : 'Back to vehicles'}
          </CtaPill>
        </Bezel>
      </div>
    );
  }

  return (
    <div className="portal-page">
      <section className="portal-page-heading">
        <h1>
          Schedule your <em className="serif-accent">test drive</em>
        </h1>
        <span>Choose your preferred schedule and provide your contact details for confirmation.</span>
      </section>

      <form onSubmit={submit} className="booking-form">
        <BookingSection number="01" title="Selected vehicle">
          <div className="selected-vehicle">
            <VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} compact />
            <div>
              <StatusPill>{vehicle.category}</StatusPill>
              <h3>Toyota {vehicle.model}</h3>
              {vehicle.year && <span>Model Year {vehicle.year}</span>}
            </div>
          </div>
        </BookingSection>

        <BookingSection number="02" title="Vehicle variant">
          <div className="choice-grid">
            {variantChoices.map((variant) => (
              <label key={variant}>
                <input
                  type="radio"
                  name="variant"
                  value={variant}
                  defaultChecked={variant === defaultVariant}
                />
                <span>{variant}</span>
              </label>
            ))}
          </div>
        </BookingSection>

        <BookingSection number="03" title="Preferred schedule">
          <div className="portal-form-grid">
            <label>
              Preferred date
              <input ref={preferredDateInput} name="date" type="date" required />
            </label>
            <label>
              Preferred time
              <select name="time" required defaultValue="">
                <option value="" disabled>
                  Select a time slot
                </option>
                {TEST_DRIVE_SLOTS.map((slot) => (
                  <option key={slot}>{slot}</option>
                ))}
              </select>
            </label>
          </div>
        </BookingSection>

        <BookingSection number="04" title="Customer information">
          <div className="portal-form-grid">
            <label>
              First name
              <input name="firstName" required />
            </label>
            <label>
              Last name
              <input name="lastName" required />
            </label>
            <label>
              Email address
              <input name="email" type="email" required />
            </label>
            <label>
              Contact number
              <input name="phone" required placeholder="+63 9XX XXX XXXX" />
            </label>
          </div>
        </BookingSection>

        {error && (
          <div className="auth-alert" role="alert">
            {error}
          </div>
        )}

        <label className="booking-consent">
          <input type="checkbox" required />
          <span>I agree to be contacted by the dealership regarding this request.</span>
        </label>

        {api.live && <TurnstileWidget onToken={setCaptchaToken} resetSignal={captchaReset} />}

        <CtaPill
          type="submit"
          className="booking-submit"
          disabled={submitting || (api.live && !captchaToken)}
        >
          {submitting ? 'Submitting…' : 'Submit test drive request'}
        </CtaPill>
      </form>
    </div>
  );
}

function AccountHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="portal-page-heading">
      <h1>{title}</h1>
      <span>{subtitle}</span>
    </section>
  );
}

function AccountPage({
  vehicles,
  page,
  onNavigate,
  onChoose,
  savedIds,
  onRemoveSaved,
  savedLoadError,
  savedLoading,
  onProfileSaved,
}: {
  onChoose: (vehicle: PortalVehicle, page: CustomerPage) => void;
  vehicles: PortalVehicle[];
  page: CustomerPage;
  onNavigate: (page: CustomerPage) => void;
  savedIds: string[];
  onRemoveSaved: (id: string) => void;
  savedLoadError: string;
  savedLoading: boolean;
  onProfileSaved: (profile: Profile) => void;
}) {
  const [savedMessage, setSavedMessage] = useState('');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [testDrives, setTestDrives] = useState<TestDrive[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [msg, setMsg] = useState('');
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadedPage, setLoadedPage] = useState<CustomerPage | null>(null);

  useEffect(() => {
    let active = true;
    if (page === 'notifications') {
      api
        .listNotifications()
        .then((items) => {
          if (active) {
            setNotices(items);
            setLoadedPage(page);
          }
        })
        .catch((error: Error) => {
          if (active) setLoadError(error.message);
        });
    }
    if (page === 'inquiries') {
      api
        .listInquiries()
        .then((items) => {
          if (active) {
            setInquiries(items);
            setLoadedPage(page);
          }
        })
        .catch((error: Error) => {
          if (active) setLoadError(error.message);
        });
    }
    if (page === 'test-drives') {
      api
        .listTestDrives()
        .then((items) => {
          if (active) {
            setTestDrives(items);
            setLoadedPage(page);
          }
        })
        .catch((error: Error) => {
          if (active) setLoadError(error.message);
        });
    }
    if (page === 'profile') {
      api
        .getProfile()
        .then((loadedProfile) => {
          if (active) {
            setProfile(loadedProfile);
            setLoadedPage(page);
          }
        })
        .catch((error: Error) => {
          if (active) setLoadError(error.message);
        });
    }
    return () => {
      active = false;
    };
  }, [page]);

  if (page === 'saved') {
    const savedVehicles = vehicles.filter((vehicle) => savedIds.includes(vehicle.id));
    return (
      <div className="portal-page">
        <AccountHeading
          title="Saved vehicles"
          subtitle="Review and compare your preferred Toyota vehicles."
        />
        {savedLoadError ? (
          <p className="auth-alert" role="alert">
            Could not load saved vehicles: {savedLoadError}
          </p>
        ) : savedLoading ? (
          <p role="status">Loading saved vehicles…</p>
        ) : (
          <>
            <div className="catalog-grid">
              {savedVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  saved
                  onSave={() => onRemoveSaved(vehicle.id)}
                  onDetails={() => onChoose(vehicle, 'details')}
                  onTestDrive={() => onChoose(vehicle, 'test-drive')}
                />
              ))}
            </div>
            {!savedVehicles.length && (
              <Bezel coreClassName="portal-empty">
                <h3>No saved vehicles</h3>
                <p>Save vehicles from the catalog to shortlist them here.</p>
                <CtaPill onClick={() => onNavigate('vehicles')}>Browse vehicles</CtaPill>
              </Bezel>
            )}
          </>
        )}
      </div>
    );
  }

  if (page === 'notifications') {
    return (
      <div className="portal-page">
        <AccountHeading
          title="Notifications"
          subtitle="Stay updated with appointments, inquiries, and dealership announcements."
        />
        {loadError ? (
          <p className="auth-alert" role="alert">
            Could not load notifications: {loadError}
          </p>
        ) : loadedPage !== page ? (
          <p role="status">Loading notifications…</p>
        ) : (
          <>
            {notices.length > 0 ? (
              <Bezel coreClassName="notification-list-core">
                {notices.map((n) => (
                  <article key={n.id} className={n.read ? '' : 'unread'}>
                    <span className="notification-dot" aria-hidden="true">
                      {n.read ? <IconCheck /> : <IconBell />}
                    </span>
                    <div>
                      <h3>{n.title}</h3>
                      <p>{n.body}</p>
                    </div>
                    <time>{n.date}</time>
                  </article>
                ))}
              </Bezel>
            ) : (
              <Bezel coreClassName="portal-empty">
                <h3>No notifications yet</h3>
                <p>Updates about your bookings and dealership inquiries will appear here.</p>
              </Bezel>
            )}
          </>
        )}
      </div>
    );
  }

  if (page === 'test-drives') {
    return (
      <div className="portal-page">
        <AccountHeading
          title="My test drives"
          subtitle="Review your submitted test-drive requests."
        />
        {loadError ? (
          <p className="auth-alert" role="alert">
            Could not load test drives: {loadError}
          </p>
        ) : loadedPage !== page ? (
          <p role="status">Loading test drives…</p>
        ) : (
          <>
            {testDrives.length > 0 ? (
              <Bezel coreClassName="inquiry-list-core">
                {testDrives.map((drive) => (
                  <article key={drive.id}>
                    <div>
                      <h3>Toyota {drive.vehicle}</h3>
                      <span>
                        {drive.variant} · {drive.date} at {drive.time}
                      </span>
                    </div>
                    <StatusPill>{drive.status}</StatusPill>
                  </article>
                ))}
              </Bezel>
            ) : (
              <Bezel coreClassName="portal-empty">
                <h3>No test drives yet</h3>
                <p>Select a Toyota model and request a preferred date and time slot.</p>
                <CtaPill onClick={() => onNavigate('test-drive')}>Schedule a test drive</CtaPill>
              </Bezel>
            )}
          </>
        )}
      </div>
    );
  }

  if (page === 'inquiries') {
    return (
      <div className="portal-page">
        <AccountHeading
          title="My inquiries"
          subtitle="Keep track of vehicle questions and dealership conversations."
        />
        <Bezel coreClassName="profile-form-core">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (inquirySubmitting) return;
              const f = e.currentTarget;
              const d = new FormData(f);
              setInquirySubmitting(true);
              try {
                await api.createInquiry(
                  String(d.get('vehicle')) || null,
                  String(d.get('subject')),
                  String(d.get('message')),
                );
                f.reset();
                setMsg('Inquiry sent');
                try {
                  setInquiries(await api.listInquiries());
                  setLoadError('');
                  setLoadedPage('inquiries');
                } catch (error) {
                  setLoadError((error as Error).message);
                }
              } catch (err) {
                setMsg((err as Error).message);
              } finally {
                setInquirySubmitting(false);
              }
            }}
          >
            <h2>New inquiry</h2>
            <div className="portal-form-grid">
              <label>
                Vehicle
                <select name="vehicle" defaultValue="">
                  <option value="">General inquiry</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      Toyota {v.model}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Subject
                <input name="subject" required maxLength={120} />
              </label>
              <label className="portal-full">
                Message
                <textarea name="message" required rows={3} maxLength={4000} />
              </label>
            </div>
            <div className="profile-actions">
              <span>{msg}</span>
              <CtaPill type="submit" disabled={inquirySubmitting}>
                {inquirySubmitting ? 'Sending…' : 'Send inquiry'}
              </CtaPill>
            </div>
          </form>
        </Bezel>

        {loadError ? (
          <p className="auth-alert" role="alert">
            Could not load inquiries: {loadError}
          </p>
        ) : loadedPage !== page ? (
          <p role="status">Loading inquiries…</p>
        ) : (
          <>
            <div className="account-metrics">
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.length}</strong>
                <span>Total inquiries</span>
              </Bezel>
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.filter((i) => i.status === 'Pending').length}</strong>
                <span>Awaiting response</span>
              </Bezel>
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.filter((i) => i.status === 'Responded').length}</strong>
                <span>Responded</span>
              </Bezel>
            </div>
            {inquiries.length > 0 ? (
              <Bezel coreClassName="inquiry-list-core">
                {inquiries.map((i) => (
                  <article key={i.id}>
                    <div>
                      <h3>{i.title}</h3>
                      <span>
                        {i.reference} · Updated {i.updated}
                      </span>
                    </div>
                    <StatusPill>{i.status}</StatusPill>
                  </article>
                ))}
              </Bezel>
            ) : (
              <Bezel coreClassName="portal-empty">
                <h3>No inquiries yet</h3>
                <p>Use the form above to message our dealership team.</p>
              </Bezel>
            )}
          </>
        )}
      </div>
    );
  }

  if (page === 'profile' && !profile) {
    return (
      <div className="portal-page">
        <AccountHeading
          title="My account & profile"
          subtitle="Manage personal information, account security, and communication preferences."
        />
        {loadError ? (
          <p className="auth-alert" role="alert">
            Could not load your profile: {loadError}
          </p>
        ) : (
          <p role="status">Loading your profile…</p>
        )}
      </div>
    );
  }

  return (
    <div className="portal-page">
      <AccountHeading
        title="My account & profile"
        subtitle="Manage personal information, account security, and communication preferences."
      />
      <div className="profile-layout">
        <Bezel coreClassName="profile-aside-core">
          <aside>
            <button type="button" onClick={() => onNavigate('test-drives')}>
              <IconCalendar />
              <span>My test drives</span>
            </button>
            <button type="button" onClick={() => onNavigate('saved')}>
              <IconBookmark />
              <span>Saved vehicles</span>
            </button>
            <button type="button" onClick={() => onNavigate('notifications')}>
              <IconBell />
              <span>Notifications</span>
            </button>
          </aside>
        </Bezel>

        <Bezel coreClassName="profile-form-core">
          <form
            key={profile ? 'loaded' : 'empty'}
            onSubmit={async (event) => {
              event.preventDefault();
              if (profileSubmitting) return;
              const d = new FormData(event.currentTarget);
              const nextProfile: Profile = {
                firstName: String(d.get('firstName')).trim(),
                lastName: String(d.get('lastName')).trim(),
                email: profile?.email ?? '',
                phone: String(d.get('phone')).trim(),
                street: String(d.get('street')).trim(),
                city: String(d.get('city')).trim(),
                province: String(d.get('province')).trim(),
              };
              setProfileSubmitting(true);
              try {
                await api.saveProfile(nextProfile);
                setProfile(nextProfile);
                onProfileSaved(nextProfile);
                setSavedMessage('Profile changes saved');
              } catch (err) {
                setSavedMessage((err as Error).message);
              } finally {
                setProfileSubmitting(false);
              }
            }}
          >
            <h2>Personal information</h2>
            <div className="profile-avatar">
              {((profile?.firstName?.[0] ?? '') + (profile?.lastName?.[0] ?? '')).toUpperCase()}
            </div>
            <div className="portal-form-grid">
              <label>
                First name
                <input name="firstName" required defaultValue={profile?.firstName} />
              </label>
              <label>
                Last name
                <input name="lastName" defaultValue={profile?.lastName} />
              </label>
              <label>
                Email address
                <input name="email" type="email" readOnly defaultValue={profile?.email} />
              </label>
              <label>
                Mobile number
                <input name="phone" defaultValue={profile?.phone} />
              </label>
              <label className="portal-full">
                Street address
                <input
                  name="street"
                  defaultValue={profile?.street}
                  placeholder="House number, street, subdivision"
                />
              </label>
              <label>
                City / municipality
                <input name="city" defaultValue={profile?.city} placeholder="Enter city" />
              </label>
              <label>
                Province
                <input name="province" defaultValue={profile?.province} placeholder="Enter province" />
              </label>
            </div>
            <div className="profile-actions">
              <span>{savedMessage}</span>
              <CtaPill type="submit" disabled={profileSubmitting}>
                {profileSubmitting ? 'Saving…' : 'Save changes'}
              </CtaPill>
            </div>
          </form>
        </Bezel>
      </div>
    </div>
  );
}

function HelpPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(0);
  const faqs = [
    [
      'How do I create a customer account?',
      'Use Customer Sign In, choose Create Account, and provide the requested contact information.',
    ],
    [
      'How can I browse available Toyota vehicles?',
      'Open Vehicles from the main navigation and use search or category filter pills.',
    ],
    [
      'How do I submit a vehicle inquiry?',
      'Open a vehicle detail page and select Inquire About This Vehicle.',
    ],
    [
      'How do I schedule a test drive?',
      'Choose Test Drive from navigation, then select a vehicle, date, and preferred time.',
    ],
  ].filter(([question]) => question.toLowerCase().includes(query.toLowerCase()));

  const categories = [
    { title: 'Account & Profile', icon: <IconUser /> },
    { title: 'Vehicle Inquiries', icon: <IconBookmark /> },
    { title: 'Test Drives', icon: <IconCalendar /> },
    { title: 'Vehicle Information', icon: <IconCar /> },
  ];

  return (
    <div className="portal-page">
      <Bezel dark>
        <section className="help-hero-core">
          <h1>
            How can we <em className="serif-accent">help</em> you?
          </h1>
          <label className="help-search-wrap" aria-label="Search help topics">
            <IconSearch />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for help, questions, or topics..."
            />
          </label>
        </section>
      </Bezel>

      <div className="help-categories">
        {categories.map((item) => (
          <Bezel key={item.title} coreClassName="help-category-core">
            <article>
              <span className="help-category-icon" aria-hidden="true">
                {item.icon}
              </span>
              <h3>{item.title}</h3>
              <p>Find guidance and step-by-step assistance from our dealership team.</p>
            </article>
          </Bezel>
        ))}
      </div>

      <section className="faq-section">
        <h2>Frequently asked questions</h2>
        <Bezel coreClassName="faq-list-core">
          {faqs.map(([question, answer], index) => (
            <article key={question} className="faq-item">
              <button
                type="button"
                aria-expanded={open === index}
                onClick={() => setOpen(open === index ? -1 : index)}
              >
                <span>{question}</span>
                {open === index ? <IconMinus /> : <IconPlus />}
              </button>
              {open === index && <p>{answer}</p>}
            </article>
          ))}
        </Bezel>
      </section>
    </div>
  );
}

export function CustomerPortal({
  isCustomer,
  customerEmail = null,
  logoutError,
  onSignIn,
  onStaffPortal,
  onLogout,
}: {
  isCustomer: boolean;
  customerEmail?: string | null;
  logoutError: string;
  onSignIn: () => void;
  onStaffPortal?: () => void;
  onLogout: () => void | Promise<void>;
}) {
  const accountKey = isCustomer ? (customerEmail ?? '__customer__') : '';
  const [page, setPage] = useState<CustomerPage>('home');
  const [bookingAttempt, setBookingAttempt] = useState(0);
  const [vehicles, setVehicles] = useState<PortalVehicle[]>([]);
  const [vehiclesLoaded, setVehiclesLoaded] = useState(false);
  const [vehicleLoadError, setVehicleLoadError] = useState('');
  const [selected, setSelected] = useState<PortalVehicle | null>(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const selectedVehicle = selected ?? vehicles[0];
  const [savedAccount, setSavedAccount] = useState<{
    key: string;
    ids: string[];
    loaded: boolean;
    error: string;
  }>({ key: '', ids: [], loaded: false, error: '' });
  const [identityAccount, setIdentityAccount] = useState<{
    key: string;
    initials: string;
    error: string;
  }>({ key: '', initials: '', error: '' });
  const [actionErrorState, setActionErrorState] = useState<{ key: string; message: string }>({
    key: '',
    message: '',
  });
  const savedIds = isCustomer && savedAccount.key === accountKey ? savedAccount.ids : [];
  const savedLoaded = isCustomer && savedAccount.key === accountKey && savedAccount.loaded;
  const savedLoadError = isCustomer && savedAccount.key === accountKey ? savedAccount.error : '';
  const initials = isCustomer && identityAccount.key === accountKey ? identityAccount.initials : '';
  const identityError = isCustomer && identityAccount.key === accountKey ? identityAccount.error : '';
  const actionError = actionErrorState.key === accountKey ? actionErrorState.message : '';

  useEffect(() => {
    api
      .listVehicles()
      .then((items) => {
        setVehicles(items);
        setVehiclesLoaded(true);
      })
      .catch((error: Error) => {
        setVehicleLoadError(error.message);
        setVehiclesLoaded(true);
      });
  }, []);

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    api
      .listSaved()
      .then((items) => {
        if (!active) return;
        setSavedAccount({ key: accountKey, ids: items, loaded: true, error: '' });
      })
      .catch((error: Error) => {
        if (!active) return;
        setSavedAccount({ key: accountKey, ids: [], loaded: true, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [isCustomer, accountKey]);

  const [catalogCategory, setCatalogCategory] = useState('All');

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    api
      .getProfile()
      .then((p) => {
        if (!active) return;
        setIdentityAccount({
          key: accountKey,
          initials: ((p.firstName[0] ?? '') + (p.lastName[0] ?? '')).toUpperCase(),
          error: '',
        });
      })
      .catch((error: Error) => {
        if (!active) return;
        setIdentityAccount({ key: accountKey, initials: '', error: error.message });
      });
    return () => {
      active = false;
    };
  }, [isCustomer, accountKey]);

  function protectedNavigate(nextPage: CustomerPage) {
    const protectedPages: CustomerPage[] = ['test-drives', 'inquiries', 'saved', 'notifications', 'profile'];
    if (protectedPages.includes(nextPage) && !isCustomer) onSignIn();
    else {
      if (nextPage === 'vehicles') setCatalogCategory('All');
      if (nextPage === 'test-drive') setBookingAttempt((n) => n + 1);
      setPage(nextPage);
    }
  }

  function chooseVehicle(vehicle: PortalVehicle, nextPage: CustomerPage) {
    setSelected(vehicle);
    setSelectedVariant(vehicle.variants[0] ?? '');
    if (nextPage === 'test-drive') setBookingAttempt((n) => n + 1);
    setPage(nextPage);
  }

  function toggleSaved(id: string) {
    if (!isCustomer) {
      onSignIn();
      return;
    }
    const on = !savedIds.includes(id);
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

  let content: ReactNode;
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
        onSelect={(vehicle) => chooseVehicle(vehicle, 'details')}
        onTestDrive={(vehicle) => chooseVehicle(vehicle, 'test-drive')}
      />
    );
  } else if (page === 'details' || page === 'test-drive') {
    if (!selectedVehicle) {
      content = (
        <div className="portal-page">
          <Bezel coreClassName="portal-empty">
            <h3>No vehicles available</h3>
            <p>There are no published vehicles available for viewing or test drives right now.</p>
            <CtaPill onClick={() => protectedNavigate('home')}>Back to home</CtaPill>
          </Bezel>
        </div>
      );
    } else if (page === 'details') {
      content = (
        <VehicleDetailsPage
          vehicle={selectedVehicle}
          selectedVariant={selectedVariant}
          onSelectVariant={setSelectedVariant}
          saved={savedIds.includes(selectedVehicle.id)}
          onSave={() => toggleSaved(selectedVehicle.id)}
          onTestDrive={() => protectedNavigate('test-drive')}
          onInquiry={() => protectedNavigate('inquiries')}
          onBack={() => setPage('vehicles')}
        />
      );
    } else {
      content = (
        <TestDrivePage
          key={`${selectedVehicle.id}-${bookingAttempt}`}
          vehicle={selectedVehicle}
          initialVariant={selectedVariant}
          isCustomer={isCustomer}
          onComplete={() => setPage(isCustomer ? 'test-drives' : 'vehicles')}
        />
      );
    }
  } else if (isCustomer && ['test-drives', 'inquiries', 'saved', 'notifications', 'profile'].includes(page)) {
    content = (
      <AccountPage
        key={`${accountKey}-${page}`}
        vehicles={vehicles}
        page={page}
        onNavigate={protectedNavigate}
        onChoose={chooseVehicle}
        savedIds={savedIds}
        onRemoveSaved={toggleSaved}
        savedLoadError={savedLoadError}
        savedLoading={!savedLoaded}
        onProfileSaved={(saved) =>
          setIdentityAccount({
            key: accountKey,
            initials: ((saved.firstName[0] ?? '') + (saved.lastName[0] ?? '')).toUpperCase(),
            error: '',
          })
        }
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
        onCategory={(category) => {
          setCatalogCategory(category);
          setPage('vehicles');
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
        onLogout={() => {
          if (['test-drives', 'inquiries', 'saved', 'notifications', 'profile'].includes(page)) {
            setPage('home');
          }
          onLogout();
        }}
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
