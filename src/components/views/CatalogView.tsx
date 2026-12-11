'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useCustomer } from '@/components/layout/CustomerShell';
import { Bezel, type CatalogSort, TabLoadingFallback, VehicleCard } from '@/components/layout/PortalShared';
import { CtaPill, IconSearch } from '@/components/ui/Icons';

export function CatalogView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    vehicles,
    vehiclesLoaded,
    vehicleLoadError,
    savedIds,
    isCustomer,
    toggleSaved,
    openSignIn,
  } = useCustomer();

  const category = searchParams.get('category') || 'All';
  const [query, setQuery] = useState('');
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

  function selectCategory(nextCategory: string) {
    const target = nextCategory === 'All' ? '/catalog' : `/catalog?category=${encodeURIComponent(nextCategory)}`;
    router.replace(target, { scroll: false });
  }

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
            onClick={() => selectCategory('All')}
          >
            All ({vehicles.length})
          </button>
          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              className={`catalog-pill ${category === cat ? 'active' : ''}`}
              onClick={() => selectCategory(cat)}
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
              onSave={() => toggleSaved(vehicle.id)}
              onDetails={() => router.push(`/vehicles/${encodeURIComponent(vehicle.id)}`)}
              onTestDrive={() => {
                const href = `/test-drive?vehicle=${encodeURIComponent(vehicle.id)}`;
                if (!isCustomer) openSignIn('sign-in', href);
                else router.push(href);
              }}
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
              selectCategory('All');
            }}
          >
            Reset filters
          </CtaPill>
        </Bezel>
      )}
    </div>
  );
}
