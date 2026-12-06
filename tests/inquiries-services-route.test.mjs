import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  handleInquiriesServicesGet,
  handleInquiriesServicesPost,
} from '../src/lib/inquiries-services-handler.mjs';

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
};

function makeClient({
  user = { id: 'user-1', email: 'aiko@example.com', email_confirmed_at: '2026-12-01T00:00:00Z' },
  customer = { id: 'cust-1', first_name: 'Aiko', last_name: 'Sato', email: 'aiko@example.com', phone: '+63 900' },
  missingCustomerIdColumn = false,
  rows = [],
  inserted = [],
} = {}) {
  return (_url, key) => ({
    auth: {
      getUser: async () =>
        user && key === 'anon-key'
          ? { data: { user }, error: null }
          : { data: { user: null }, error: new Error('invalid token') },
    },
    from: (table) => {
      let hasCustomerIdFilter = false;
      const chain = {
        select: () => chain,
        eq: (column) => {
          if (table === 'inquiries_services' && column === 'customer_id') hasCustomerIdFilter = true;
          return chain;
        },
        ilike: () => chain,
        order: async () => {
          if (missingCustomerIdColumn && hasCustomerIdFilter) {
            return { data: null, error: { code: '42703' } };
          }
          return { data: rows, error: null };
        },
        maybeSingle: async () => ({ data: customer, error: null }),
        insert: async (payload) => {
          if (missingCustomerIdColumn && 'customer_id' in payload) {
            return { error: { code: '42703' } };
          }
          inserted.push(payload);
          return { error: null };
        },
      };
      return chain;
    },
  });
}

test('rejects unauthenticated requests and missing server config on inquiries-services', async () => {
  const missingEnv = await handleInquiriesServicesGet(
    new Request('https://shop.example/api/inquiries-services'),
    { env: {}, createClient: makeClient() },
  );
  assert.equal(missingEnv.status, 503);

  const noAuth = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', { method: 'POST', body: '{}' }),
    { env: validEnv, createClient: makeClient() },
  );
  assert.equal(noAuth.status, 401);
});

test('validates payload and inserts inquiry/service with customer_id', async () => {
  const bad = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({ vehicleName: 'Toyota Vios', category: 'Invalid', details: 'Hi' }),
    }),
    { env: validEnv, createClient: makeClient() },
  );
  assert.equal(bad.status, 400);

  const inserted = [];
  const ok = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({
        vehicleName: 'Toyota Fortuner GR-S',
        category: 'Service & repair',
        details: 'Transmission Issues on my car',
        serviceDate: '2026-12-09',
      }),
    }),
    { env: validEnv, createClient: makeClient({ inserted }) },
  );
  assert.equal(ok.status, 201);
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].customer_id, 'cust-1');
  assert.equal(inserted[0].customer_name, 'Aiko Sato');
  assert.equal(inserted[0].category, 'Service & repair');
  assert.equal(inserted[0].status, 'New');
});

test('falls back cleanly on GET and POST when customer_id column is missing (42703)', async () => {
  const inserted = [];
  const postRes = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({
        vehicleName: 'Toyota Fortuner GR-S',
        category: 'Service & repair',
        details: 'Transmission Issues on my car',
        serviceDate: '2026-12-09',
      }),
    }),
    { env: validEnv, createClient: makeClient({ missingCustomerIdColumn: true, inserted }) },
  );
  assert.equal(postRes.status, 201);
  assert.equal(inserted.length, 1);
  assert.equal('customer_id' in inserted[0], false);
  assert.equal(inserted[0].email, 'aiko@example.com');

  const sampleRow = {
    id: 'row-1',
    vehicle_name: 'Toyota Fortuner GR-S',
    category: 'Service & repair',
    details: 'Transmission Issues on my car',
    service_date: '2026-12-09',
    status: 'New',
    created_at: '2026-12-07T01:00:00Z',
  };
  const getRes = await handleInquiriesServicesGet(
    new Request('https://shop.example/api/inquiries-services', {
      headers: { authorization: 'Bearer tok' },
    }),
    { env: validEnv, createClient: makeClient({ missingCustomerIdColumn: true, rows: [sampleRow] }) },
  );
  assert.equal(getRes.status, 200);
  assert.deepEqual(getRes.body.items, [sampleRow]);
});
