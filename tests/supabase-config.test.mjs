import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTableDebouncer, getSupabaseConfig } from '../src/lib/supabase-config.mjs';

test('demo mode requires both Supabase values to be unset', () => {
  assert.equal(getSupabaseConfig(undefined, undefined), null);
  assert.deepEqual(getSupabaseConfig('https://example.supabase.co', 'anon-key'), {
    url: 'https://example.supabase.co',
    key: 'anon-key',
  });
  assert.throws(() => getSupabaseConfig('https://example.supabase.co', undefined), /Set both/);
  assert.throws(() => getSupabaseConfig(undefined, 'anon-key'), /Set both/);
});

test('createTableDebouncer coalesces rapid bursts per table and supports clear()', async () => {
  const flushed = [];
  const debouncer = createTableDebouncer((table) => flushed.push(table), 25);

  debouncer.trigger('vehicles');
  debouncer.trigger('vehicles');
  debouncer.trigger('notifications');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.deepEqual(flushed, ['vehicles', 'notifications']);

  debouncer.trigger('test_drives');
  debouncer.clear();
  await new Promise((resolve) => setTimeout(resolve, 45));
  assert.deepEqual(flushed, ['vehicles', 'notifications']);
});
