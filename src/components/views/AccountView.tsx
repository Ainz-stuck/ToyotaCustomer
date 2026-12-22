'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCustomer } from '@/components/layout/CustomerShell';
import {
  type AccountTab,
  BackBreadcrumb,
  Bezel,
  StatusPill,
  TabLoadingFallback,
  VehicleCard,
} from '@/components/layout/PortalShared';
import { CtaPill, IconBell, IconBookmark, IconCalendar, IconCheck, IconSearch } from '@/components/ui/Icons';
import { api, type InquiryCategory, type Profile } from '@/lib/utils/api';
import { INQUIRY_CATEGORIES, INQUIRY_STATUSES } from '@/lib/validators/inquiry';
import { canCustomerCancelStatus } from '@/lib/validators/test-drive';

const VALID_TABS: AccountTab[] = ['profile', 'test-drives', 'inquiries', 'saved', 'notifications'];

function AccountHeading({
  title,
  subtitle,
  backLabel,
  onBack,
}: {
  title: string;
  subtitle: string;
  backLabel?: string;
  onBack?: () => void;
}) {
  return (
    <>
      {onBack && <BackBreadcrumb label={`Back to ${backLabel ?? 'My account'}`} onClick={onBack} />}
      <section className="portal-page-heading">
        <h1>{title}</h1>
        <span>{subtitle}</span>
      </section>
    </>
  );
}

function CancelRequestAction({
  id,
  status,
  confirmingId,
  cancellingId,
  onStart,
  onKeep,
  onConfirm,
}: {
  id: string;
  status: string;
  confirmingId: string | null;
  cancellingId: string | null;
  onStart: () => void;
  onKeep: () => void;
  onConfirm: () => void;
}) {
  if (!canCustomerCancelStatus(status)) return null;
  const busy = cancellingId === id;
  if (confirmingId === id) {
    return (
      <div className="request-cancel-confirm" role="group" aria-label="Confirm cancellation">
        <button type="button" className="request-cancel-keep" disabled={busy} onClick={onKeep}>
          Keep
        </button>
        <button type="button" className="request-cancel-danger" disabled={busy} onClick={onConfirm}>
          {busy ? 'Cancelling…' : 'Confirm cancel'}
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="request-cancel-trigger"
      disabled={Boolean(cancellingId)}
      onClick={onStart}
    >
      Cancel
    </button>
  );
}

function AccountViewBody({
  tab,
  initialInquiryVehicle,
  fromParam,
}: {
  tab: AccountTab;
  initialInquiryVehicle: string;
  fromParam: string;
}) {
  const router = useRouter();
  const {
    vehicles,
    vehiclesLoaded,
    vehicleLoadError,
    savedIds,
    savedLoaded,
    savedLoadError,
    toggleSaved,
    inquiries,
    inquiriesLoaded,
    inquiriesLoadError,
    testDrives,
    testDrivesLoaded,
    testDrivesLoadError,
    notices,
    noticesLoaded,
    noticesLoadError,
    profile,
    profileLoaded,
    profileLoadError,
    goBack,
    refreshAccountTab,
    onInquiryCreated,
    onInquiryCancelled,
    onTestDriveCancelled,
    onProfileSaved,
  } = useCustomer();

  const [savedMessage, setSavedMessage] = useState('');
  const [savedIsError, setSavedIsError] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgIsError, setMsgIsError] = useState(false);
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryQuery, setInquiryQuery] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState('All');
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    refreshAccountTab(tab);
  }, [tab, refreshAccountTab]);

  async function runCancel(id: string, action: () => Promise<void>, onSuccess: () => void) {
    if (cancellingId) return;
    setCancelError('');
    setCancellingId(id);
    try {
      await action();
      setConfirmingId(null);
      onSuccess();
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : 'Could not cancel this request.');
    } finally {
      setCancellingId(null);
    }
  }

  let backLabel: string | undefined;
  let onBack: (() => void) | undefined;
  if (tab === 'saved' || tab === 'notifications') {
    backLabel = 'My account';
    onBack = () => goBack('/account?tab=profile');
  } else if (tab === 'profile') {
    backLabel = 'Home';
    onBack = () => goBack('/');
  } else if (tab === 'test-drives' && fromParam === 'profile') {
    backLabel = 'My account';
    onBack = () => goBack('/account?tab=profile');
  } else if (tab === 'inquiries' && fromParam === 'details' && initialInquiryVehicle) {
    backLabel = initialInquiryVehicle;
    onBack = () => goBack('/catalog');
  }

  if (tab === 'saved') {
    if (vehicleLoadError) {
      return (
        <div className="portal-page" role="alert">
          Could not load vehicle data: {vehicleLoadError}
        </div>
      );
    }
    if (!vehiclesLoaded) {
      return <TabLoadingFallback message="Loading Toyota vehicles…" />;
    }
    const savedVehicles = vehicles.filter((vehicle) => savedIds.includes(vehicle.id));
    return (
      <div className="portal-page">
        <AccountHeading
          title="Saved vehicles"
          subtitle="Review and compare your preferred Toyota vehicles."
          backLabel={backLabel}
          onBack={onBack}
        />
        {savedLoadError ? (
          <p className="auth-alert" role="alert">
            Could not load saved vehicles: {savedLoadError}
          </p>
        ) : !savedLoaded ? (
          <p role="status">Loading saved vehicles…</p>
        ) : (
          <>
            <div className="catalog-grid">
              {savedVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  saved
                  onSave={() => toggleSaved(vehicle.id)}
                  onDetails={() => router.push(`/vehicles/${encodeURIComponent(vehicle.id)}`)}
                  onTestDrive={() => router.push(`/test-drive?vehicle=${encodeURIComponent(vehicle.id)}`)}
                />
              ))}
            </div>
            {!savedVehicles.length && (
              <Bezel coreClassName="portal-empty">
                <h3>No saved vehicles</h3>
                <p>Save vehicles from the catalog to shortlist them here.</p>
                <CtaPill onClick={() => router.push('/catalog')}>Browse vehicles</CtaPill>
              </Bezel>
            )}
          </>
        )}
      </div>
    );
  }

  if (tab === 'notifications') {
    return (
      <div className="portal-page">
        <AccountHeading
          title="Notifications"
          subtitle="Stay updated with appointments, inquiries, and dealership announcements."
          backLabel={backLabel}
          onBack={onBack}
        />
        {noticesLoadError ? (
          <p className="auth-alert" role="alert">
            Could not load notifications: {noticesLoadError}
          </p>
        ) : !noticesLoaded ? (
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

  if (tab === 'test-drives') {
    return (
      <div className="portal-page">
        <AccountHeading
          title="My test drives"
          subtitle="Review your submitted test-drive requests."
          backLabel={backLabel}
          onBack={onBack}
        />
        {testDrivesLoadError ? (
          <p className="auth-alert" role="alert">
            Could not load test drives: {testDrivesLoadError}
          </p>
        ) : !testDrivesLoaded ? (
          <p role="status">Loading test drives…</p>
        ) : (
          <>
            {cancelError && (
              <p className="auth-alert" role="alert">
                {cancelError}
              </p>
            )}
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
                    <div className="request-row-actions">
                      <StatusPill>{drive.status}</StatusPill>
                      <CancelRequestAction
                        id={drive.id}
                        status={drive.status}
                        confirmingId={confirmingId}
                        cancellingId={cancellingId}
                        onStart={() => {
                          setCancelError('');
                          setConfirmingId(drive.id);
                        }}
                        onKeep={() => setConfirmingId(null)}
                        onConfirm={() =>
                          void runCancel(
                            drive.id,
                            () => api.cancelTestDrive(drive.id),
                            () => onTestDriveCancelled(drive.id),
                          )
                        }
                      />
                    </div>
                  </article>
                ))}
              </Bezel>
            ) : (
              <Bezel coreClassName="portal-empty">
                <h3>No test drives yet</h3>
                <p>Select a Toyota model and request a preferred date and time slot.</p>
                <CtaPill onClick={() => router.push('/test-drive')}>Schedule a test drive</CtaPill>
              </Bezel>
            )}
          </>
        )}
      </div>
    );
  }

  if (tab === 'inquiries') {
    const vehicleOptions = Array.from(new Set(vehicles.map((v) => `Toyota ${v.model}`)));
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
          backLabel={backLabel}
          onBack={onBack}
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
                const created = await api.createInquiry({
                  vehicleName: String(d.get('vehicle') ?? 'General inquiry'),
                  category: String(d.get('category')) as InquiryCategory,
                  details: String(d.get('details') ?? ''),
                  serviceDate: String(d.get('serviceDate') ?? '') || null,
                });
                f.reset();
                setMsgIsError(false);
                setMsg('Request submitted');
                onInquiryCreated(created);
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

        {inquiriesLoadError ? (
          <p className="auth-alert" role="alert">
            Could not load inquiries &amp; services: {inquiriesLoadError}
          </p>
        ) : !inquiriesLoaded ? (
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

            {cancelError && (
              <p className="auth-alert" role="alert">
                {cancelError}
              </p>
            )}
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
                    <div className="request-row-actions">
                      <StatusPill>{i.status}</StatusPill>
                      <CancelRequestAction
                        id={i.id}
                        status={i.status}
                        confirmingId={confirmingId}
                        cancellingId={cancellingId}
                        onStart={() => {
                          setCancelError('');
                          setConfirmingId(i.id);
                        }}
                        onKeep={() => setConfirmingId(null)}
                        onConfirm={() =>
                          void runCancel(
                            i.id,
                            () => api.cancelInquiry(i.id),
                            () => onInquiryCancelled(i.id),
                          )
                        }
                      />
                    </div>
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

  if (!profile) {
    return (
      <div className="portal-page">
        <AccountHeading
          title="My account & profile"
          subtitle="Manage personal information, account security, and communication preferences."
          backLabel={backLabel}
          onBack={onBack}
        />
        {profileLoadError ? (
          <p className="auth-alert" role="alert">
            Could not load your profile: {profileLoadError}
          </p>
        ) : !profileLoaded ? (
          <p role="status">Loading your profile…</p>
        ) : (
          <p className="auth-alert" role="alert">
            Could not load your profile.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="portal-page">
      <AccountHeading
        title="My account & profile"
        subtitle="Manage personal information, account security, and communication preferences."
        backLabel={backLabel}
        onBack={onBack}
      />
      <div className="profile-layout">
        <Bezel coreClassName="profile-aside-core">
          <aside>
            <Link href="/account?tab=test-drives&from=profile">
              <IconCalendar />
              <span>My test drives</span>
            </Link>
            <Link href="/account?tab=saved">
              <IconBookmark />
              <span>Saved vehicles</span>
            </Link>
            <Link href="/account?tab=notifications">
              <IconBell />
              <span>Notifications</span>
            </Link>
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
                onProfileSaved(nextProfile);
                setSavedIsError(false);
                setSavedMessage('Profile changes saved');
              } catch (err) {
                setSavedIsError(true);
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
                <input
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  placeholder="09171234567"
                  defaultValue={profile?.phone}
                />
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
              <span className={savedIsError ? 'auth-alert' : ''} role={savedIsError ? 'alert' : 'status'}>
                {savedMessage}
              </span>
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

export function AccountView() {
  const searchParams = useSearchParams();
  const { isCustomer, sessionChecked, customerEmail, openSignIn } = useCustomer();
  const rawTab = searchParams.get('tab');
  const tab: AccountTab = VALID_TABS.includes(rawTab as AccountTab) ? (rawTab as AccountTab) : 'profile';
  const initialInquiryVehicle = searchParams.get('vehicle') ?? '';
  const fromParam = searchParams.get('from') ?? '';

  if (!sessionChecked) {
    return <TabLoadingFallback />;
  }
  if (!isCustomer) {
    return (
      <div className="portal-page">
        <Bezel coreClassName="portal-empty">
          <h3>Customer sign in required</h3>
          <p>Sign in to your Toyota customer account to view your bookings, inquiries, and profile.</p>
          <CtaPill onClick={() => openSignIn('sign-in')}>Customer sign in</CtaPill>
        </Bezel>
      </div>
    );
  }

  return (
    <AccountViewBody
      key={`${customerEmail ?? '__customer__'}-${tab}`}
      tab={tab}
      initialInquiryVehicle={initialInquiryVehicle}
      fromParam={fromParam}
    />
  );
}
