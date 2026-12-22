import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getMockVehicles } from '@/lib/vehicles/demo-vehicles';
import { findVehicleByModel, mapPublicVehicleRow, vehiclePhotoFor } from '@/lib/vehicles/mapper';

test('vehiclePhotoFor normalizes optional Toyota prefix and casing', () => {
  assert.match(vehiclePhotoFor('Toyota Vios') ?? '', /content\.toyota\.com\.ph/);
  assert.equal(vehiclePhotoFor('Toyota Vios'), vehiclePhotoFor('  vios '));
  assert.equal(vehiclePhotoFor('Unknown Model'), null);
});

test('mapPublicVehicleRow prefers lowest variant price when catalogSource is present and falls back to model photo', () => {
  const mapped = mapPublicVehicleRow({
    id: 'vios',
    model: 'Vios',
    category: 'Sedan',
    year: 2026,
    seats: 5,
    price: 900000,
    catalog_source: 'zigwheels',
    spec_source: 'toyota',
    availability: 'Available',
    summary: null,
    image_url: null,
    variants: ['Fallback Trim'],
    variant_details: [
      { name: '1.3 J MT', price: 738000, engine: '1.3L', transmission: 'MT' },
      { name: '1.5 G CVT', price: 1039000, engine: '1.5L', transmission: 'CVT' },
    ],
  });

  assert.equal(mapped.price, 738000);
  assert.deepEqual(mapped.variants, ['1.3 J MT', '1.5 G CVT']);
  assert.equal(mapped.seats, '5');
  assert.equal(mapped.summary, '');
  assert.match(mapped.imageUrl ?? '', /content\.toyota\.com\.ph/);
});

test('getMockVehicles resolves all 36 demo models with photos and variant prices', async () => {
  const vehicles = await getMockVehicles();
  assert.equal(vehicles.length, 36);
  const vios = vehicles.find((v) => v.id === 'vios');
  assert.ok(vios && vios.variants.length > 0 && vios.price !== null && vios.imageUrl);
});

test('findVehicleByModel locates GR Supra regardless of casing or surrounding spaces', async () => {
  const vehicles = await getMockVehicles();
  const supra = findVehicleByModel(vehicles, '  gr supra ');
  assert.equal(supra?.id, 'gr-supra');
  assert.equal(supra?.model, 'GR Supra');
  assert.equal(findVehicleByModel(vehicles, 'Unknown Model'), null);
});

test('Commuter Deluxe resolves to the local transparent PNG cutout even for legacy opaque DB URLs', async () => {
  assert.equal(vehiclePhotoFor('Commuter Deluxe'), '/images/vehicles/commuter-deluxe.png');

  const remapped = mapPublicVehicleRow({
    id: 'commuter-deluxe',
    model: 'Commuter Deluxe',
    category: 'Van',
    year: 2026,
    seats: 15,
    price: 1686000,
    catalog_source: 'zigwheels',
    spec_source: 'zigwheels',
    availability: 'Available',
    summary: null,
    image_url: 'https://content.toyota.com.ph/uploads/prices/953/002_953_1764823152132_000.webp',
    variants: [],
    variant_details: [],
  });
  assert.equal(remapped.imageUrl, '/images/vehicles/commuter-deluxe.png');

  const custom = mapPublicVehicleRow({
    id: 'commuter-deluxe',
    model: 'Commuter Deluxe',
    category: 'Van',
    year: 2026,
    seats: 15,
    price: 1686000,
    catalog_source: 'zigwheels',
    spec_source: 'zigwheels',
    availability: 'Available',
    summary: null,
    image_url: 'https://example.com/custom-commuter.png',
    variants: [],
    variant_details: [],
  });
  assert.equal(custom.imageUrl, 'https://example.com/custom-commuter.png');

  const cutout = await readFile(new URL('../public/images/vehicles/commuter-deluxe.png', import.meta.url));
  assert.equal(cutout.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
});

test('Zenix resolves to the live Toyota PH cutout and remaps the expired 403 CDN URL', () => {
  const liveZenixUrl = 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1797467431616_000.webp';
  assert.equal(vehiclePhotoFor('Zenix'), liveZenixUrl);

  const remapped = mapPublicVehicleRow({
    id: 'zenix',
    model: 'Zenix',
    category: 'MPV',
    year: 2026,
    seats: 7,
    price: 1676000,
    catalog_source: 'zigwheels',
    spec_source: 'zigwheels',
    availability: 'Available',
    summary: null,
    image_url: 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp',
    variants: [],
    variant_details: [],
  });
  assert.equal(remapped.imageUrl, liveZenixUrl);

  const custom = mapPublicVehicleRow({
    id: 'zenix',
    model: 'Zenix',
    category: 'MPV',
    year: 2026,
    seats: 7,
    price: 1676000,
    catalog_source: 'zigwheels',
    spec_source: 'zigwheels',
    availability: 'Available',
    summary: null,
    image_url: 'https://example.com/custom-zenix.webp',
    variants: [],
    variant_details: [],
  });
  assert.equal(custom.imageUrl, 'https://example.com/custom-zenix.webp');
});
