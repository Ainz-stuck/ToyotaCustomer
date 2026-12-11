import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { toyotaVariantCatalog, type VehicleVariant } from '@/lib/vehicles/variants';

test('includes all 32 Toyota Negros Occidental models with clean valid variants', () => {
  const models = Object.entries(toyotaVariantCatalog);
  assert.equal(models.length, 32);

  for (const [slug, variants] of models) {
    assert.ok(variants.length > 0, `${slug} should have at least one variant`);
    const names = new Set<string>();
    for (const variant of variants) {
      assert.ok(variant.name.length > 0 && variant.name.length <= 100, `${slug} invalid variant name`);
      assert.ok(!names.has(variant.name), `${slug} duplicate variant ${variant.name}`);
      names.add(variant.name);
      assert.ok(variant.price === null || variant.price >= 0, `${slug} negative variant price`);
      assert.doesNotMatch(variant.engine ?? '', /FULL SPECS/i);
      assert.doesNotMatch(variant.transmission ?? '', /FULL SPECS/i);
      if (/M\/T/i.test(variant.name)) {
        assert.doesNotMatch(
          `${variant.engine ?? ''} ${variant.transmission ?? ''}`,
          /\b(CVT|A\/T|AT)\b/i,
          `${slug} ${variant.name}`,
        );
      }
    }
  }

  assert.equal(toyotaVariantCatalog.vios.length, 4);
  assert.equal(toyotaVariantCatalog.fortuner.length, 7);
  assert.equal(toyotaVariantCatalog.tamaraw.length, 11);
});

test('schema and lineup SQL expose variant_details safely on public_vehicles', async () => {
  const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  const lineup = await readFile(new URL('../supabase/toyota-lineup.sql', import.meta.url), 'utf8');
  assert.match(schema, /variant_details\s+jsonb\s+not null default '\[\]'::jsonb/i);
  assert.match(schema, /select distinct on \(v\.model, v\.year\)/i);
  assert.match(schema, /grant select \([^)]*variant_details[^)]*\) on public\.vehicles to anon/i);
  assert.match(lineup, /vehicles_variant_details_array/i);
  assert.match(lineup, /select distinct on \(v\.model, v\.year\)/i);
  assert.match(lineup, /grant select \([^)]*variant_details[^)]*\) on public\.vehicles to anon/i);
  for (const [slug, variants] of Object.entries(toyotaVariantCatalog)) {
    const prices = variants.map((v) => v.price).filter((p): p is number => p !== null);
    if (prices.length > 0) {
      assert.equal(variants[0].price, Math.min(...prices), `${slug} first variant should be lowest priced`);
    }
  }
  const sqlVariants = new Map<string, VehicleVariant[]>();
  for (const match of lineup.matchAll(/^\s*\('([^']+)',[\s\S]*?'(\[.*?\])'::jsonb\),?$/gm)) {
    sqlVariants.set(match[1].toLowerCase().replace(/\s+/g, '-'), JSON.parse(match[2]) as VehicleVariant[]);
  }
  for (const [slug, variants] of Object.entries(toyotaVariantCatalog)) {
    assert.deepEqual(sqlVariants.get(slug), variants, `${slug} SQL variant_details must match variants.ts`);
  }
});
