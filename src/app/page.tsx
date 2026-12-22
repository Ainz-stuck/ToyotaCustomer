'use client';
/* eslint-disable @next/next/no-img-element -- vehicle photos use runtime-provided URLs */
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import grSupraShowroom from '../../public/images/gr-supra-showroom.jpg';
import { useCustomer } from '@/components/layout/CustomerShell';
import { Bezel, formatVehiclePriceLabel, VehicleVisual } from '@/components/layout/PortalShared';
import {
  CtaPill,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconPause,
  IconPlay,
} from '@/components/ui/Icons';
import { findVehicleByModel } from '@/lib/vehicles/mapper';

export default function HomePage() {
  const router = useRouter();
  const { vehicles, isCustomer, openSignIn } = useCustomer();
  const [activeVehicleIndex, setActiveVehicleIndex] = useState(0);
  const [rotationPaused, setRotationPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [failedHeroUrls, setFailedHeroUrls] = useState<Record<string, true>>({});
  const safeVehicleIndex =
    vehicles.length > 0 && activeVehicleIndex < vehicles.length ? activeVehicleIndex : 0;
  const activeVehicle = vehicles[safeVehicleIndex] ?? vehicles[0];
  const activeHeroImage =
    activeVehicle?.imageUrl && !failedHeroUrls[activeVehicle.imageUrl] ? activeVehicle.imageUrl : null;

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
    if (vehicles.length < 2 || safeVehicleIndex === 0) return;
    const nextVehicle = vehicles[(safeVehicleIndex + 1) % vehicles.length];
    if (nextVehicle?.imageUrl && !failedHeroUrls[nextVehicle.imageUrl]) {
      const image = new window.Image();
      image.src = nextVehicle.imageUrl;
    }
  }, [safeVehicleIndex, failedHeroUrls, vehicles]);

  function showVehicle(index: number) {
    setActiveVehicleIndex((index + vehicles.length) % vehicles.length);
  }

  function navigateTestDrive(href: string) {
    if (!isCustomer) openSignIn('sign-in', href);
    else router.push(href);
  }

  function handleScheduleSupra() {
    const supra = findVehicleByModel(vehicles, 'GR Supra');
    const href = supra ? `/test-drive?vehicle=${encodeURIComponent(supra.id)}` : '/test-drive';
    navigateTestDrive(href);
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
            <CtaPill onClick={() => router.push('/catalog')}>Explore vehicles</CtaPill>
            <CtaPill variant="secondary" onClick={() => navigateTestDrive('/test-drive')}>
              Book a test drive
            </CtaPill>
          </div>
        </div>

        <Bezel dark className="hero-stage-shell" coreClassName="hero-vehicle-shell">
          <div
            className={`hero-vehicle ${activeHeroImage ? 'has-image' : ''}`}
            role="group"
            aria-label="Featured Toyota vehicles"
          >
            <div className="hero-vehicle-top">
              <span className="hero-vehicle-brand">TOYOTA</span>
              {activeVehicle && (
                <span className="hero-vehicle-price">{formatVehiclePriceLabel(activeVehicle)}</span>
              )}
            </div>

            {activeHeroImage && activeVehicle ? (
              <img
                key={activeVehicle.id}
                ref={(img) => {
                  if (img && img.complete && img.naturalWidth === 0) {
                    setFailedHeroUrls((prev) => (prev[activeHeroImage] ? prev : { ...prev, [activeHeroImage]: true }));
                  }
                }}
                src={activeHeroImage}
                alt={`Representative photo for Toyota ${activeVehicle.model}`}
                loading="eager"
                fetchPriority="high"
                onError={() =>
                  setFailedHeroUrls((prev) => (prev[activeHeroImage] ? prev : { ...prev, [activeHeroImage]: true }))
                }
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
                    {String(safeVehicleIndex + 1).padStart(2, '0')} /{' '}
                    {String(vehicles.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Show previous vehicle"
                    onClick={() => showVehicle(safeVehicleIndex - 1)}
                  >
                    <IconArrowLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Show next vehicle"
                    onClick={() => showVehicle(safeVehicleIndex + 1)}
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
          <CtaPill variant="secondary" onClick={() => router.push('/catalog')}>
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
                <CtaPill
                  variant="secondary"
                  onClick={() => router.push(`/vehicles/${encodeURIComponent(vehicle.id)}`)}
                >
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
                    onClick={() => router.push(`/catalog?category=${encodeURIComponent(category.name)}`)}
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
            <CtaPill onClick={handleScheduleSupra}>Schedule a test drive</CtaPill>
          </div>
        </Bezel>
      </section>
    </>
  );
}
