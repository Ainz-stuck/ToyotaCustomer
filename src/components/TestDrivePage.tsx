'use client';
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { api, type PortalVehicle } from '../lib/api';
import { TEST_DRIVE_SLOTS } from '../lib/config';
import { isFutureSchedule, todayInManila } from '../lib/test-drive-validation.mjs';
import { CtaPill, IconCheck } from './Icons';
import { BackBreadcrumb, Bezel, StatusPill, VehicleVisual } from './PortalShared';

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

export function TestDrivePage({
  vehicle,
  initialVariant,
  isCustomer,
  backLabel = 'Vehicles',
  onBack,
  onComplete,
}: {
  vehicle: PortalVehicle;
  initialVariant: string;
  isCustomer: boolean;
  backLabel?: string;
  onBack?: () => void;
  onComplete: () => void;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const preferredDateInput = useRef<HTMLInputElement>(null);
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const variantChoices = useMemo(() => [...vehicle.variants, 'Not sure yet'], [vehicle.variants]);
  const defaultVariant =
    initialVariant && variantChoices.includes(initialVariant) ? initialVariant : variantChoices[0];

  useEffect(() => {
    if (preferredDateInput.current) preferredDateInput.current.min = todayInManila();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isCustomer) {
      setError('Sign in to submit a test-drive request.');
      return;
    }
    const d = new FormData(event.currentTarget);
    setError('');
    setSubmitting(true);
    try {
      await api.submitTestDrive({
        vehicle,
        variant: String(d.get('variant')),
        date: String(d.get('date')),
        time: String(d.get('time')),
        firstName: String(d.get('firstName')),
        lastName: String(d.get('lastName')),
        email: String(d.get('email')),
        phone: String(d.get('phone')),
      });
      setSubmitted(true);
    } catch (e) {
      setError((e as Error).message);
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
      {onBack && <BackBreadcrumb label={`Back to ${backLabel}`} onClick={onBack} />}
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
              <input
                ref={preferredDateInput}
                name="date"
                type="date"
                value={preferredDate}
                onChange={(event) => {
                  const nextDate = event.target.value;
                  setPreferredDate(nextDate);
                  if (preferredTime && !isFutureSchedule(nextDate, preferredTime)) {
                    setPreferredTime('');
                  }
                }}
                required
              />
            </label>
            <label>
              Preferred time
              <select
                name="time"
                required
                value={preferredTime}
                onChange={(event) => setPreferredTime(event.target.value)}
              >
                <option value="" disabled>
                  Select a time slot
                </option>
                {TEST_DRIVE_SLOTS.map((slot) => {
                  const elapsed = Boolean(preferredDate) && !isFutureSchedule(preferredDate, slot);
                  return (
                    <option key={slot} value={slot} disabled={elapsed}>
                      {elapsed ? `${slot} (Passed)` : slot}
                    </option>
                  );
                })}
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

        <CtaPill
          type="submit"
          className="booking-submit"
          disabled={submitting}
        >
          {submitting ? 'Submitting…' : 'Submit test drive request'}
        </CtaPill>
      </form>
    </div>
  );
}
