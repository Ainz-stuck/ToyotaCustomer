import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createTableDebouncer,
  getSupabaseConfig,
  getSupabaseRestHeaders,
  subscribeSupabaseTables,
} from '@/lib/supabase/config';

test('demo mode requires both Supabase values to be unset', () => {
  assert.equal(getSupabaseConfig(undefined, undefined), null);
  assert.deepEqual(getSupabaseConfig('https://example.supabase.co', 'anon-key'), {
    url: 'https://example.supabase.co',
    key: 'anon-key',
  });
  assert.throws(() => getSupabaseConfig('https://example.supabase.co', undefined), /Set both/);
  assert.throws(() => getSupabaseConfig(undefined, 'anon-key'), /Set both/);
});

test('getSupabaseRestHeaders omits Authorization Bearer for sb_publishable_ keys', () => {
  assert.deepEqual(getSupabaseRestHeaders('sb_publishable_abc123'), {
    apikey: 'sb_publishable_abc123',
  });
  assert.deepEqual(getSupabaseRestHeaders('eyJhbGciOiJIUzI1NiJ9.payload.sig'), {
    apikey: 'eyJhbGciOiJIUzI1NiJ9.payload.sig',
    Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
  });
});

test('createTableDebouncer coalesces rapid bursts per table and supports clear()', async () => {
  const flushed: string[] = [];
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

test('subscribeSupabaseTables registers postgres_changes listeners and cleans up channel', async () => {
  const handlers = new Map<string, () => void>();
  const removed: string[] = [];
  let subscribed = false;
  const fakeChannel = {
    name: '',
    on: (
      event: 'postgres_changes',
      filter: { event: '*'; schema: 'public'; table: string },
      cb: () => void,
    ) => {
      handlers.set(`${event}:${filter.schema}.${filter.table}`, cb);
      return fakeChannel;
    },
    subscribe: () => {
      subscribed = true;
      return fakeChannel;
    },
  };
  const fakeClient = {
    channel: (name: string) => {
      fakeChannel.name = name;
      return fakeChannel;
    },
    removeChannel: async (ch: typeof fakeChannel) => {
      removed.push(ch.name);
    },
  };

  const refreshed: string[] = [];
  const unsubscribe = subscribeSupabaseTables(
    fakeClient as unknown as Parameters<typeof subscribeSupabaseTables>[0],
    ['vehicles', 'notifications'],
    (table) => refreshed.push(table),
    'test-channel',
    20,
  );

  assert.equal(subscribed, true);
  assert.equal(handlers.size, 2);
  handlers.get('postgres_changes:public.vehicles')?.();
  handlers.get('postgres_changes:public.vehicles')?.();
  await new Promise((resolve) => setTimeout(resolve, 45));
  assert.deepEqual(refreshed, ['vehicles']);

  handlers.get('postgres_changes:public.notifications')?.();
  unsubscribe();
  await new Promise((resolve) => setTimeout(resolve, 45));
  assert.deepEqual(refreshed, ['vehicles']);
  assert.deepEqual(removed, ['test-channel']);
});
