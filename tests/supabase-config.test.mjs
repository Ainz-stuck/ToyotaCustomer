import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSupabaseConfig } from '../src/lib/supabase-config.mjs';

test('demo mode requires both Supabase values to be unset', () => {
  assert.equal(getSupabaseConfig(undefined, undefined), null);
  assert.deepEqual(getSupabaseConfig('https://example.supabase.co', 'anon-key'), {
    url: 'https://example.supabase.co',
    key: 'anon-key',
  });
  assert.throws(() => getSupabaseConfig('https://example.supabase.co', undefined), /Set both/);
  assert.throws(() => getSupabaseConfig(undefined, 'anon-key'), /Set both/);
});
