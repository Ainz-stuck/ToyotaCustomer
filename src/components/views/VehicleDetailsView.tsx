'use client';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCustomer } from '@/components/layout/CustomerShell';
import {
  BackBreadcrumb,
  Bezel,
  catalogSources,
  StatusPill,
  TabLoadingFallback,
  VehicleVisual,
} from '@/components/layout/PortalShared';
import { CtaPill, IconArrowUpRight, IconCheck, IconHeart } from '@/components/ui/Icons';
import { formatPrice } from '@/lib/utils/format-price';

export function VehicleDetailsView() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = params.id ?? '';
  let vehicleId = rawId;
  try {
    vehicleId = decodeURIComponent(rawId);
  } catch {
    // Keep raw param so malformed percent-encoding falls through to not-found UI.
  }
  const {
    vehicles,
    vehiclesLoaded,
    vehicleLoadError,
    savedIds,
    isCustomer,
    toggleSaved,
    openSignIn,
    goBack,
  } = useCustomer();

  const [selectedVariant, setSelectedVariant] = useState('');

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

  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) {
    const removedFromCatalog = vehicles.length > 0 && Boolean(vehicleId);
    return (
      <div className="portal-page">
        <Bezel coreClassName="portal-empty">
          <h3>{removedFromCatalog ? 'This vehicle is no longer available' : 'No vehicles available'}</h3>
          <p>
            {removedFromCatalog
              ? 'Choose another published Toyota model from the vehicle catalog.'
              : 'There are no published vehicles available for viewing or test drives right now.'}
          </p>
          <CtaPill onClick={() => router.push(removedFromCatalog ? '/catalog' : '/')}>
            {removedFromCatalog ? 'Back to vehicles' : 'Back to home'}
          </CtaPill>
        </Bezel>
      </div>
    );
  }

  const saved = savedIds.includes(vehicle.id);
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

  function handleScheduleTestDrive() {
    const search = new URLSearchParams({ vehicle: vehicle!.id });
    if (activeVariant) search.set('variant', activeVariant);
    const href = `/test-drive?${search.toString()}`;
    if (!isCustomer) openSignIn('sign-in', href);
    else router.push(href);
  }

  function handleInquiry() {
    const search = new URLSearchParams({
      tab: 'inquiries',
      vehicle: `Toyota ${vehicle!.model}`,
      from: 'details',
    });
    const href = `/account?${search.toString()}`;
    if (!isCustomer) openSignIn('sign-in', href);
    else router.push(href);
  }

  return (
    <div className="portal-page">
      <BackBreadcrumb label={`Back to Vehicles / Toyota ${vehicle.model}`} onClick={() => goBack('/catalog')} />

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
                    onClick={() => setSelectedVariant(variant)}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="detail-action-stack">
            <CtaPill onClick={handleScheduleTestDrive}>Schedule a test drive</CtaPill>
            <button type="button" className="secondary-button" onClick={handleInquiry}>
              Inquire about this vehicle
            </button>
            <button type="button" className="save-detail" onClick={() => toggleSaved(vehicle.id)}>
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
                        onClick={() => setSelectedVariant(variant.name)}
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
