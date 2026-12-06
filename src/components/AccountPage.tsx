'use client';
import { useEffect, useState } from 'react';
import {
  api,
  type Inquiry,
  type InquiryCategory,
  type Notice,
  type PortalVehicle,
  type Profile,
  type TestDrive,
} from '../lib/api';
import { INQUIRY_CATEGORIES, INQUIRY_STATUSES } from '../lib/inquiry-validation.mjs';
import { CtaPill, IconBell, IconBookmark, IconCalendar, IconCheck, IconSearch } from './Icons';
import { Bezel, type CustomerPage, StatusPill, VehicleCard } from './PortalShared';

function AccountHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="portal-page-heading">
      <h1>{title}</h1>
      <span>{subtitle}</span>
    </section>
  );
}

export function AccountPage({
  vehicles,
  page,
  onNavigate,
  onChoose,
  savedIds,
  onRemoveSaved,
  savedLoadError,
  savedLoading,
  initialInquiryVehicle = '',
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
  initialInquiryVehicle?: string;
  onProfileSaved: (profile: Profile) => void;
}) {
  const [savedMessage, setSavedMessage] = useState('');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [testDrives, setTestDrives] = useState<TestDrive[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [msg, setMsg] = useState('');
  const [msgIsError, setMsgIsError] = useState(false);
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryQuery, setInquiryQuery] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState('All');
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
    const vehicleOptions = vehicles.map((v) => `Toyota ${v.model}`);
    const defaultVehicle =
      initialInquiryVehicle && vehicleOptions.includes(initialInquiryVehicle)
        ? initialInquiryVehicle
        : 'General inquiry';
    const normalizedQuery = inquiryQuery.trim().toLowerCase();
    const filteredInquiries = inquiries.filter((entry) => {
      if (inquiryStatus !== 'All' && entry.status !== inquiryStatus) return false;
      if (!normalizedQuery) return true;
      return `${entry.vehicle} ${entry.category} ${entry.details} ${entry.status}`
        .toLowerCase()
        .includes(normalizedQuery);
    });

    return (
      <div className="portal-page">
        <AccountHeading
          title="Inquiries & services"
          subtitle="Track your car inquiries alongside vehicle service and repair requests."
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
                await api.createInquiry({
                  vehicleName: String(d.get('vehicle') ?? 'General inquiry'),
                  category: String(d.get('category')) as InquiryCategory,
                  details: String(d.get('details') ?? ''),
                  serviceDate: String(d.get('serviceDate') ?? '') || null,
                });
                f.reset();
                setMsgIsError(false);
                setMsg('Request submitted');
                try {
                  setInquiries(await api.listInquiries());
                  setLoadError('');
                  setLoadedPage('inquiries');
                } catch (error) {
                  setLoadError((error as Error).message);
                }
              } catch (err) {
                setMsgIsError(true);
                setMsg((err as Error).message);
              } finally {
                setInquirySubmitting(false);
              }
            }}
          >
            <h2>New inquiry or service request</h2>
            <div className="portal-form-grid">
              <label>
                Type
                <select name="category" defaultValue="Car inquiry">
                  {INQUIRY_CATEGORIES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Vehicle
                <select key={defaultVehicle} name="vehicle" defaultValue={defaultVehicle}>
                  <option value="General inquiry">General inquiry</option>
                  {vehicleOptions.map((label) => (
                    <option key={label} value={label}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Preferred date (optional)
                <input name="serviceDate" type="date" />
              </label>
              <label className="portal-full">
                Inquiry or service details
                <textarea
                  name="details"
                  required
                  rows={3}
                  maxLength={4000}
                  placeholder="e.g. Financing quote or brake pad repair"
                />
              </label>
            </div>
            <div className="profile-actions">
              <span className={msgIsError ? 'auth-alert' : ''} role={msgIsError ? 'alert' : 'status'}>
                {msg}
              </span>
              <CtaPill type="submit" disabled={inquirySubmitting}>
                {inquirySubmitting ? 'Submitting…' : 'Submit request'}
              </CtaPill>
            </div>
          </form>
        </Bezel>

        {loadError ? (
          <p className="auth-alert" role="alert">
            Could not load inquiries &amp; services: {loadError}
          </p>
        ) : loadedPage !== page ? (
          <p role="status">Loading inquiries &amp; services…</p>
        ) : (
          <>
            <div className="account-metrics">
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.length}</strong>
                <span>Total entries</span>
                <small>Inquiries and service jobs</small>
              </Bezel>
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.filter((i) => i.category === 'Car inquiry').length}</strong>
                <span>Car inquiries</span>
                <small>Customer questions by model</small>
              </Bezel>
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.filter((i) => i.category === 'Service & repair').length}</strong>
                <span>Service &amp; repair</span>
                <small>Maintenance and repair requests</small>
              </Bezel>
              <Bezel coreClassName="account-metric-core">
                <strong>{inquiries.filter((i) => i.status === 'Completed').length}</strong>
                <span>Completed</span>
                <small>Resolved or finished</small>
              </Bezel>
            </div>

            <div className="inquiry-queue-head">
              <div>
                <h2>Inquiries &amp; service queue</h2>
                <span>
                  {filteredInquiries.length} {filteredInquiries.length === 1 ? 'record' : 'records'}
                </span>
              </div>
              <div className="inquiry-queue-controls">
                <label className="catalog-search-box" aria-label="Search records">
                  <IconSearch />
                  <input
                    value={inquiryQuery}
                    onChange={(event) => setInquiryQuery(event.target.value)}
                    placeholder="Search records"
                  />
                </label>
                <label className="catalog-sort-field">
                  <select
                    aria-label="Filter by status"
                    value={inquiryStatus}
                    onChange={(event) => setInquiryStatus(event.target.value)}
                  >
                    <option value="All">All statuses</option>
                    {INQUIRY_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {filteredInquiries.length > 0 ? (
              <Bezel coreClassName="inquiry-list-core">
                {filteredInquiries.map((i) => (
                  <article key={i.id}>
                    <div>
                      <div className="inquiry-entry-top">
                        <h3>{i.vehicle}</h3>
                        <span className="inquiry-type-badge">{i.category}</span>
                      </div>
                      <p className="inquiry-details-copy">{i.details}</p>
                      <span>
                        {i.serviceDate ? `Preferred date ${i.serviceDate} · ` : ''}Submitted {i.created}
                      </span>
                    </div>
                    <StatusPill>{i.status}</StatusPill>
                  </article>
                ))}
              </Bezel>
            ) : (
              <Bezel coreClassName="portal-empty">
                <h3>{inquiries.length === 0 ? 'No inquiries or services yet' : 'No matching records'}</h3>
                <p>
                  {inquiries.length === 0
                    ? 'Use the form above to send a car inquiry or schedule a service request.'
                    : 'Try changing your search or status filter.'}
                </p>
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
