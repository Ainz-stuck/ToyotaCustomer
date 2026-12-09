import assert from 'node:assert/strict';
import test from 'node:test';
import { getMockVehicles } from '../src/lib/demo-vehicles.mjs';
import { findVehicleByModel, mapPublicVehicleRow, vehiclePhotoFor } from '../src/lib/vehicle-mapper.mjs';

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
