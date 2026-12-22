'use client';
/* eslint-disable @next/next/no-img-element -- vehicle photos use runtime-provided URLs */
import Image from 'next/image';
import { type ReactNode, useState } from 'react';
import toyotaGanaLogoDark from '../../../public/images/toyota-gana-logo-dark.png';
import toyotaGanaLogoLight from '../../../public/images/toyota-gana-logo-light.png';
import { IconArrowLeft, IconHeart } from '@/components/ui/Icons';
import type { PortalVehicle } from '@/lib/utils/api';
import { formatPrice } from '@/lib/utils/format-price';

export type AccountTab = 'profile' | 'test-drives' | 'inquiries' | 'saved' | 'notifications';
export type CatalogSort = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export const catalogSources = {
  zigwheels: { label: 'Zigwheels Philippines', url: 'https://www.zigwheels.ph/new-cars/toyota' },
  toyota: { label: 'Toyota Philippines', url: 'https://toyota.com.ph/hilux-fleet' },
} as const;

export function BrandLogo({
  tone = 'light',
  className = '',
  priority = false,
}: {
  tone?: 'light' | 'dark';
  className?: string;
  priority?: boolean;
}) {
  return (
    <span className={`brand-logo ${className}`.trim()}>
      <Image
        src={tone === 'dark' ? toyotaGanaLogoDark : toyotaGanaLogoLight}
        alt="Toyota — Global Agri-Food, Hardware & Automotive Group (GANA)"
        preload={priority}
        sizes="(max-width: 767px) 115px, 140px"
        className="brand-logo-img"
      />
    </span>
  );
}

export function BackBreadcrumb({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="breadcrumb-button" onClick={onClick}>
      <IconArrowLeft />
      <span>{label}</span>
    </button>
  );
}

export function Bezel({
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

export function TabLoadingFallback({ message = 'Loading Toyota view…' }: { message?: string }) {
  return (
    <div className="portal-page portal-loading-state" role="status">
      <Bezel coreClassName="portal-empty">
        <p>{message}</p>
      </Bezel>
    </div>
  );
}

export function VehicleVisual({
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
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (imageUrl && failedUrl !== imageUrl) {
    return (
      <div className={`vehicle-visual has-image ${compact ? 'compact' : ''}`}>
        <img
          ref={(img) => {
            if (img && img.complete && img.naturalWidth === 0) setFailedUrl(imageUrl);
          }}
          src={imageUrl}
          alt={`Representative photo for Toyota ${model}`}
          loading={eager ? 'eager' : 'lazy'}
          decoding={eager ? 'sync' : 'async'}
          onError={() => setFailedUrl(imageUrl)}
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

export function StatusPill({ children }: { children: ReactNode }) {
  return (
    <span className={`portal-status ${String(children).toLowerCase().replaceAll(' ', '-')}`}>
      {children}
    </span>
  );
}

export function formatVehiclePriceLabel(vehicle: PortalVehicle) {
  if (vehicle.price === null && vehicle.catalogSource) return 'Price not announced';
  return `${vehicle.catalogSource && vehicle.price !== null ? 'From ' : ''}${formatPrice(vehicle.price)}`;
}

export function VehicleCard({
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
