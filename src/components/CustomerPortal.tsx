'use client';
/* eslint-disable @next/next/no-img-element -- vehicle photos come from Supabase Storage URLs */
import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { api, type PortalVehicle, type Profile, type Inquiry, type Notice } from '../lib/api';
import { DEALERSHIP_NAME, TEST_DRIVE_SLOTS } from '../lib/config';

export type CustomerPage = 'home' | 'vehicles' | 'details' | 'test-drive' | 'inquiries' | 'saved' | 'notifications' | 'profile' | 'help';



const portalNavigation: { id: CustomerPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'test-drive', label: 'Test Drive' },
  { id: 'inquiries', label: 'My Inquiries' },
  { id: 'help', label: 'Help' },
];

function PortalLogo() {
  return <div className="portal-logo"><span>T</span><strong>TOYOTA</strong></div>;
}

function PortalHeader({ page, onNavigate, onSignIn, isCustomer, onLogout, initials }: { initials: string; page: CustomerPage; onNavigate: (page: CustomerPage) => void; onSignIn: () => void; isCustomer: boolean; onLogout: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="portal-header">
      <button className="portal-brand-button" onClick={() => onNavigate('home')}><PortalLogo /><small>Customer Portal</small></button>
      <nav className={menuOpen ? 'open' : ''}>
        {portalNavigation.map((item) => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => { onNavigate(item.id); setMenuOpen(false); }}>{item.label}</button>)}
      </nav>
      <div className="portal-account-actions">
        {isCustomer ? (
          <><button className="portal-account" onClick={() => onNavigate('profile')}>{initials || '•'}</button><button className="portal-logout" onClick={onLogout}>Log out</button></>
        ) : <button className="primary-button" onClick={onSignIn}>Customer sign in</button>}
      </div>
      <button className="portal-menu" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle menu">Menu</button>
    </header>
  );
}

function PortalFooter({ onNavigate }: { onNavigate: (page: CustomerPage) => void }) {
  return (
    <footer className="portal-footer">
      <div><PortalLogo /><p>Explore Toyota vehicles and connect with our dealership team.</p></div>
      <div><strong>Explore</strong><button onClick={() => onNavigate('vehicles')}>Vehicles</button><button onClick={() => onNavigate('test-drive')}>Book a test drive</button></div>
      <div><strong>Customer</strong><button onClick={() => onNavigate('profile')}>My account</button><button onClick={() => onNavigate('help')}>Help & support</button></div>
      <p className="portal-copyright">© {new Date().getFullYear()} {DEALERSHIP_NAME}. All rights reserved.</p>
    </footer>
  );
}

function VehicleVisual({ model, imageUrl, compact = false }: { model: string; imageUrl?: string | null; compact?: boolean }) {
  if (imageUrl) return <div className={`vehicle-visual has-image ${compact ? 'compact' : ''}`}><img src={imageUrl} alt={`Toyota ${model}`} loading="lazy" /></div>;
  return <div className={`vehicle-visual ${compact ? 'compact' : ''}`}><span className="vehicle-silhouette">T</span><small>Toyota {model}</small></div>;
}

function VehicleCard({ vehicle, saved, onSave, onDetails, onTestDrive }: { vehicle: PortalVehicle; saved: boolean; onSave: () => void; onDetails: () => void; onTestDrive: () => void }) {
  return (
    <article className="portal-vehicle-card">
      <VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} />
      <button className={`save-button ${saved ? 'saved' : ''}`} onClick={onSave} aria-label={saved ? 'Remove saved vehicle' : 'Save vehicle'}>{saved ? '♥' : '♡'}</button>
      <p className="eyebrow">{vehicle.category}</p><h3>Toyota {vehicle.model}</h3><span>Model Year {vehicle.year}</span>
      <div className="vehicle-card-facts"><span><strong>{vehicle.seats}</strong> Seats</span><span><strong>{vehicle.year}</strong> Model year</span><span><strong>{vehicle.variants.length || '—'}</strong> {vehicle.variants.length === 1 ? 'Variant' : 'Variants'}</span></div>
      <StatusPill>{vehicle.availability}</StatusPill>
      <div className="vehicle-card-actions"><button className="secondary-button" onClick={onDetails}>View details</button><button className="primary-button" onClick={onTestDrive}>Test drive</button></div>
    </article>
  );
}

function StatusPill({ children }: { children: ReactNode }) {
  return <span className={`portal-status ${String(children).toLowerCase().replaceAll(' ', '-')}`}>{children}</span>;
}

function HomePage({ onNavigate, vehicles, onSelect, onCategory }: { onNavigate: (page: CustomerPage) => void; vehicles: PortalVehicle[]; onSelect: (vehicle: PortalVehicle) => void; onCategory: (category: string) => void }) {
  return (
    <>
      <section className="portal-hero">
        <div><p className="eyebrow">Discover Toyota</p><h1>Find the Toyota<br />that moves you.</h1><span>Explore our vehicle collection, discover features, and connect with our dealership for your next automotive experience.</span><div><button className="primary-button" onClick={() => onNavigate('vehicles')}>Explore vehicles</button><button className="hero-link" onClick={() => onNavigate('test-drive')}>Book a test drive →</button></div></div>
        <div className="hero-vehicle"><span>TOYOTA</span><b>{vehicles[0]?.model.toUpperCase() ?? ''}</b><i /></div>
      </section>
      <section className="portal-section">
        <div className="portal-section-heading"><div><p className="eyebrow">Our collection</p><h2>Explore featured vehicles</h2></div><button onClick={() => onNavigate('vehicles')}>View all vehicles →</button></div>
        <div className="featured-grid">{vehicles.slice(0, 3).map((vehicle) => <article key={vehicle.id} className="featured-card"><VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} /><p>{vehicle.category}</p><h3>Toyota {vehicle.model}</h3><span>{vehicle.summary}</span><button onClick={() => onSelect(vehicle)}>View details →</button></article>)}</div>
      </section>
      <section className="category-section"><p className="eyebrow">Find your match</p><h2>Explore by vehicle category</h2><div>{Array.from(new Set(vehicles.map((v) => v.category))).map((category) => <button key={category} onClick={() => onCategory(category)}><strong>{category}</strong><span>Explore Toyota {category.toLowerCase()} models →</span></button>)}</div></section>
      <section className="experience-banner"><div className="experience-art"><span>T</span></div><div><p className="eyebrow">Experience Toyota</p><h2>See it. Feel it. Drive it.</h2><p>Submit a test drive request and coordinate your preferred schedule with our dealership team.</p><button className="primary-button" onClick={() => onNavigate('test-drive')}>Schedule a test drive</button></div></section>
    </>
  );
}

function CatalogPage({ vehicles, initialCategory, savedIds, onSave, onSelect, onTestDrive }: { initialCategory: string; vehicles: PortalVehicle[]; savedIds: string[]; onSave: (id: string) => void; onSelect: (vehicle: PortalVehicle) => void; onTestDrive: (vehicle: PortalVehicle) => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const categories = useMemo(() => Array.from(new Set(vehicles.map((v) => v.category))), [vehicles]);
  const shown = useMemo(() => vehicles.filter((vehicle) => (category === 'All' || vehicle.category === category) && vehicle.model.toLowerCase().includes(query.toLowerCase())), [vehicles, query, category]);
  return (
    <div className="portal-page">
      <section className="portal-page-heading"><p className="eyebrow">Find your Toyota</p><h1>Explore our vehicles</h1><span>Find the Toyota vehicle that matches your needs and lifestyle.</span></section>
      <div className="catalog-toolbar"><label>Search vehicles<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search vehicle model" /></label><label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option>All</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label></div>
      <div className="catalog-meta"><strong>{shown.length} vehicles</strong><span>Current filters: {category}</span></div>
      <div className="catalog-grid">{shown.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} saved={savedIds.includes(vehicle.id)} onSave={() => onSave(vehicle.id)} onDetails={() => onSelect(vehicle)} onTestDrive={() => onTestDrive(vehicle)} />)}</div>
      {!shown.length && <div className="portal-empty">No vehicles match your search.</div>}
    </div>
  );
}

function VehicleDetailsPage({ vehicle, saved, onSave, onTestDrive, onInquiry }: { vehicle: PortalVehicle; saved: boolean; onSave: () => void; onTestDrive: () => void; onInquiry: () => void }) {
  return (
    <div className="portal-page">
      <button className="breadcrumb-button" onClick={() => history.back()}>Home / Vehicles / Toyota {vehicle.model}</button>
      <section className="detail-hero"><VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} /><div><p className="eyebrow">{vehicle.category}</p><h1>Toyota {vehicle.model}</h1><span>Model Year {vehicle.year}</span><StatusPill>{vehicle.availability}</StatusPill><div className="detail-price"><small>Dealership display price</small><strong>Price on request</strong><span>Final pricing and availability are subject to confirmation.</span></div><button className="primary-button" onClick={onTestDrive}>Schedule a test drive</button><button className="secondary-button" onClick={onInquiry}>Inquire about this vehicle</button><button className="save-detail" onClick={onSave}>{saved ? '♥ Saved vehicle' : '♡ Save vehicle'}</button></div></section>
      <section className="detail-content"><article><h2>Vehicle overview</h2><p>{vehicle.summary || `Explore the Toyota ${vehicle.model} through our dealership’s vehicle catalog.`} Final pricing and availability are confirmed by our dealership team.</p></article><article><h2>Technical specifications</h2><dl><div><dt>Brand</dt><dd>Toyota</dd></div><div><dt>Model</dt><dd>{vehicle.model}</dd></div><div><dt>Model year</dt><dd>{vehicle.year}</dd></div><div><dt>Category</dt><dd>{vehicle.category}</dd></div><div><dt>Seating capacity</dt><dd>{vehicle.seats}</dd></div></dl></article>{vehicle.variants.length > 0 && <article><h2>Available variants</h2><ul>{vehicle.variants.map((v) => <li key={v}>{v}</li>)}</ul></article>}</section>
    </div>
  );
}

function TestDrivePage({ vehicle, onComplete }: { vehicle: PortalVehicle; onComplete: () => void }) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const d = new FormData(event.currentTarget); setError('');
    try { await api.submitTestDrive({ vehicle, variant: String(d.get('variant')), date: String(d.get('date')), time: String(d.get('time')), firstName: String(d.get('firstName')), lastName: String(d.get('lastName')), email: String(d.get('email')), phone: String(d.get('phone')) }); setSubmitted(true); }
    catch (e) { setError((e as Error).message); }
  }
  if (submitted) return <div className="portal-page portal-confirmation"><span>✓</span><p className="eyebrow">Request received</p><h1>Your test drive is being reviewed</h1><p>Our dealership team will confirm your requested schedule shortly.</p><button className="primary-button" onClick={onComplete}>View my test drives</button></div>;
  return (
    <div className="portal-page booking-page"><section className="portal-page-heading"><p className="eyebrow">Experience Toyota</p><h1>Schedule your test drive</h1><span>Choose a preferred schedule and provide your contact information.</span></section>
      <form onSubmit={submit} className="booking-form">
        <BookingSection number="1" title="Selected vehicle"><div className="selected-vehicle"><VehicleVisual model={vehicle.model} imageUrl={vehicle.imageUrl} compact /><div><StatusPill>{vehicle.category}</StatusPill><h3>Toyota {vehicle.model}</h3><span>Model Year {vehicle.year}</span></div></div></BookingSection>
        <BookingSection number="2" title="Vehicle variant"><div className="choice-grid">{[...vehicle.variants, 'Not sure yet'].map((variant, index) => <label key={variant}><input type="radio" name="variant" value={variant} defaultChecked={index === 0} />{variant}</label>)}</div></BookingSection>
        <BookingSection number="3" title="Preferred schedule"><div className="portal-form-grid"><label>Preferred date<input name="date" type="date" required /></label><label>Preferred time<select name="time" required defaultValue=""><option value="" disabled>Select a time slot</option>{TEST_DRIVE_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}</select></label></div></BookingSection>
        <BookingSection number="4" title="Customer information"><div className="portal-form-grid"><label>First name<input name="firstName" required /></label><label>Last name<input name="lastName" required /></label><label>Email address<input name="email" type="email" required /></label><label>Contact number<input name="phone" required placeholder="+63 9XX XXX XXXX" /></label></div></BookingSection>
        {error && <div className="auth-alert" role="alert">{error}</div>}<label className="booking-consent"><input type="checkbox" required />I agree to be contacted by the dealership regarding this request.</label><button className="primary-button booking-submit" type="submit">Submit test drive request</button>
      </form>
    </div>
  );
}

function BookingSection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="booking-section"><div className="booking-title"><span>{number}</span><h2>{title}</h2></div>{children}</section>;
}

function AccountPage({ vehicles, page, onNavigate, onChoose, savedIds, onRemoveSaved }: { onChoose: (vehicle: PortalVehicle, page: CustomerPage) => void; vehicles: PortalVehicle[]; page: CustomerPage; onNavigate: (page: CustomerPage) => void; savedIds: string[]; onRemoveSaved: (id: string) => void }) {
  const [savedMessage, setSavedMessage] = useState('');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (page === 'notifications') api.listNotifications().then(setNotices).catch(() => {});
    if (page === 'inquiries') api.listInquiries().then(setInquiries).catch(() => {});
    if (page === 'profile') api.getProfile().then(setProfile).catch(() => {});
  }, [page]);
  if (page === 'saved') {
    const savedVehicles = vehicles.filter((vehicle) => savedIds.includes(vehicle.id));
    return <div className="portal-page"><AccountHeading title="Saved vehicles" subtitle="Review and compare your preferred Toyota vehicles." /><div className="catalog-grid">{savedVehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} saved onSave={() => onRemoveSaved(vehicle.id)} onDetails={() => onChoose(vehicle, 'details')} onTestDrive={() => onChoose(vehicle, 'test-drive')} />)}</div>{!savedVehicles.length && <div className="portal-empty"><h3>No saved vehicles</h3><p>Save vehicles from the catalog to see them here.</p><button className="primary-button" onClick={() => onNavigate('vehicles')}>Browse vehicles</button></div>}</div>;
  }
  if (page === 'notifications') return <div className="portal-page"><AccountHeading title="Notifications" subtitle="Stay updated with appointments, inquiries, and dealership announcements." /><div className="notification-list">{notices.map((n) => <article key={n.id} className={n.read ? '' : 'unread'}><span>{n.read ? '✓' : '●'}</span><div><h3>{n.title}</h3><p>{n.body}</p></div><time>{n.date}</time></article>)}</div>{!notices.length && <div className="portal-empty"><h3>No notifications yet</h3></div>}</div>;
  if (page === 'inquiries') return <div className="portal-page"><AccountHeading title="My inquiries" subtitle="Keep track of vehicle questions and dealership conversations." />
    <form className="profile-form" onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; const d = new FormData(f); try { await api.createInquiry(String(d.get('vehicle')) || null, String(d.get('subject')), String(d.get('message'))); f.reset(); setInquiries(await api.listInquiries()); setMsg('Inquiry sent'); } catch (err) { setMsg((err as Error).message); } }}><h2>New inquiry</h2><div className="portal-form-grid"><label>Vehicle<select name="vehicle" defaultValue=""><option value="">General inquiry</option>{vehicles.map((v) => <option key={v.id} value={v.id}>Toyota {v.model}</option>)}</select></label><label>Subject<input name="subject" required /></label><label className="portal-full">Message<textarea name="message" required rows={3} /></label></div><div className="profile-actions"><span>{msg}</span><button className="primary-button">Send inquiry</button></div></form>
    <div className="account-metrics"><span><strong>{inquiries.length}</strong>Total inquiries</span><span><strong>{inquiries.filter((i) => i.status === 'Pending').length}</strong>Awaiting response</span><span><strong>{inquiries.filter((i) => i.status === 'Responded').length}</strong>Responded</span></div>
    <div className="inquiry-list">{inquiries.map((i) => <article key={i.id}><div><h3>{i.title}</h3><span>{i.reference} · Updated {i.updated}</span></div><StatusPill>{i.status}</StatusPill></article>)}</div></div>;
  return (
    <div className="portal-page"><AccountHeading title="My account & profile" subtitle="Manage personal information, account security, and communication preferences." />
      <div className="profile-layout"><aside>{['Profile information', 'Contact details', 'Address', 'Password & security', 'Preferences'].map((item) => <button key={item}>{item}</button>)}<button onClick={() => onNavigate('saved')}>Saved vehicles</button><button onClick={() => onNavigate('notifications')}>Notifications</button></aside>
        <form key={profile ? 'loaded' : 'empty'} className="profile-form" onSubmit={async (event) => { event.preventDefault(); const d = new FormData(event.currentTarget); try { await api.saveProfile({ firstName: String(d.get('firstName')), lastName: String(d.get('lastName')), email: profile?.email ?? '', phone: String(d.get('phone')), street: String(d.get('street')), city: String(d.get('city')), province: String(d.get('province')) }); setSavedMessage('Profile changes saved'); } catch (err) { setSavedMessage((err as Error).message); } }}>
          <h2>Personal information</h2><div className="profile-avatar">{(profile?.firstName?.[0] ?? '') + (profile?.lastName?.[0] ?? '')}</div><div className="portal-form-grid"><label>First name<input name="firstName" defaultValue={profile?.firstName} /></label><label>Last name<input name="lastName" defaultValue={profile?.lastName} /></label><label>Email address<input name="email" type="email" readOnly defaultValue={profile?.email} /></label><label>Mobile number<input name="phone" defaultValue={profile?.phone} /></label><label className="portal-full">Street address<input name="street" defaultValue={profile?.street} placeholder="House number, street, subdivision" /></label><label>City / municipality<input name="city" defaultValue={profile?.city} placeholder="Enter city" /></label><label>Province<input name="province" defaultValue={profile?.province} placeholder="Enter province" /></label></div><div className="profile-actions"><span>{savedMessage}</span><button className="primary-button">Save changes</button></div>
        </form></div>
    </div>
  );
}

function AccountHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <section className="portal-page-heading"><p className="eyebrow">Customer account</p><h1>{title}</h1><span>{subtitle}</span></section>;
}

function HelpPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(0);
  const faqs = [
    ['How do I create a customer account?', 'Use Customer Sign In, choose Create Account, and provide the requested contact information.'],
    ['How can I browse available Toyota vehicles?', 'Open Vehicles from the main navigation and use search or category filters.'],
    ['How do I submit a vehicle inquiry?', 'Open a vehicle detail page and select Inquire About This Vehicle.'],
    ['How do I schedule a test drive?', 'Choose Test Drive from navigation, then select a vehicle, date, and preferred time.'],
  ].filter(([question]) => question.toLowerCase().includes(query.toLowerCase()));
  return <div className="portal-page"><section className="help-hero"><p className="eyebrow">Customer assistance center</p><h1>How can we help you?</h1><label><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search for help, questions, or topics..." /></label></section><div className="help-categories">{['Account & Profile', 'Vehicle Inquiries', 'Test Drives', 'Vehicle Information'].map((item) => <article key={item}><span>T</span><h3>{item}</h3><p>Find information and step-by-step assistance.</p></article>)}</div><section className="faq-section"><h2>Frequently asked questions</h2>{faqs.map(([question, answer], index) => <article key={question}><button onClick={() => setOpen(open === index ? -1 : index)}>{question}<span>{open === index ? '−' : '+'}</span></button>{open === index && <p>{answer}</p>}</article>)}</section></div>;
}

export function CustomerPortal({ isCustomer, onSignIn, onStaffPortal, onLogout }: { isCustomer: boolean; onSignIn: () => void; onStaffPortal: () => void; onLogout: () => void }) {
  const [page, setPage] = useState<CustomerPage>('home');
  const [vehicles, setVehicles] = useState<PortalVehicle[]>([]);
  const [selected, setSelected] = useState<PortalVehicle | null>(null);
  const selectedVehicle = selected ?? vehicles[0];
  const [savedState, setSavedIds] = useState<string[]>([]);
  const savedIds = isCustomer ? savedState : [];
  useEffect(() => { api.listVehicles().then(setVehicles).catch(() => {}); }, []);
  useEffect(() => { if (isCustomer) api.listSaved().then(setSavedIds).catch(() => {}); }, [isCustomer]);
  const [catalogCategory, setCatalogCategory] = useState('All');
  const [initials, setInitials] = useState('');
  useEffect(() => {
    if (!isCustomer) return;
    api.getProfile().then((p) => setInitials(((p.firstName[0] ?? '') + (p.lastName[0] ?? '')).toUpperCase())).catch(() => {});
  }, [isCustomer]);

  function protectedNavigate(nextPage: CustomerPage) {
    const protectedPages: CustomerPage[] = ['inquiries', 'saved', 'notifications', 'profile'];
    if (protectedPages.includes(nextPage) && !isCustomer) onSignIn();
    else setPage(nextPage);
  }
  function chooseVehicle(vehicle: PortalVehicle, nextPage: CustomerPage) { setSelected(vehicle); setPage(nextPage); }
  function toggleSaved(id: string) { if (!isCustomer) { onSignIn(); return; } const on = !savedIds.includes(id); setSavedIds((ids) => on ? [...ids, id] : ids.filter((i) => i !== id)); api.setSaved(id, on).catch(() => setSavedIds((ids) => on ? ids.filter((i) => i !== id) : [...ids, id])); }

  let content: ReactNode;
  if (page === 'vehicles') content = <CatalogPage key={catalogCategory} initialCategory={catalogCategory} vehicles={vehicles} savedIds={savedIds} onSave={toggleSaved} onSelect={(vehicle) => chooseVehicle(vehicle, 'details')} onTestDrive={(vehicle) => chooseVehicle(vehicle, 'test-drive')} />;
  else if (page === 'details' && selectedVehicle) content = <VehicleDetailsPage vehicle={selectedVehicle} saved={savedIds.includes(selectedVehicle.id)} onSave={() => toggleSaved(selectedVehicle.id)} onTestDrive={() => setPage('test-drive')} onInquiry={() => protectedNavigate('inquiries')} />;
  else if (page === 'test-drive' && selectedVehicle) content = <TestDrivePage vehicle={selectedVehicle} onComplete={() => protectedNavigate('inquiries')} />;
  else if (['inquiries', 'saved', 'notifications', 'profile'].includes(page)) content = <AccountPage vehicles={vehicles} page={page} onNavigate={protectedNavigate} onChoose={chooseVehicle} savedIds={savedIds} onRemoveSaved={toggleSaved} />;
  else if (page === 'help') content = <HelpPage />;
  else content = <HomePage onNavigate={(next) => { if (next === 'vehicles') setCatalogCategory('All'); setPage(next); }} vehicles={vehicles} onSelect={(vehicle) => chooseVehicle(vehicle, 'details')} onCategory={(category) => { setCatalogCategory(category); setPage('vehicles'); }} />;

  return (
    <div className="customer-portal">
      <PortalHeader initials={isCustomer ? initials : ''} page={page} onNavigate={protectedNavigate} onSignIn={onSignIn} isCustomer={isCustomer} onLogout={onLogout} />
      {isCustomer && <div className="account-shortcuts"><button onClick={() => protectedNavigate('saved')}>Saved vehicles</button><button onClick={() => protectedNavigate('notifications')}>Notifications</button><button onClick={() => protectedNavigate('profile')}>My account</button></div>}
      <main>{content}</main>
      <PortalFooter onNavigate={protectedNavigate} />
      <button className="staff-portal-link" onClick={onStaffPortal}>Staff portal</button>
    </div>
  );
}
