import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleInquiriesServicesPost } from '../src/lib/inquiries-services-handler.mjs';

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
};

function makeClient({
  user = { id: 'user-1', email: 'aiko@example.com', email_confirmed_at: '2026-12-01T00:00:00Z' },
  customer = { id: 'cust-1', first_name: 'Aiko', last_name: 'Sato', email: 'aiko@example.com', phone: '+63 900' },
  missingRpc = false,
  rpcAllowed = true,
  missingCustomerIdColumn = false,
  recentCount = 0,
  inserted = [],
} = {}) {
  return (_url, key) => ({
    auth: {
      getUser: async () =>
        user && key === 'anon-key'
          ? { data: { user }, error: null }
          : { data: { user: null }, error: new Error('invalid token') },
    },
    rpc: async (_fn, args) => {
      if (missingRpc || missingCustomerIdColumn) {
        return { data: null, error: { code: 'PGRST202' } };
      }
      if (!rpcAllowed) return { data: { allowed: false, item: null }, error: null };
      const item = {
        id: 'row-rpc-1',
        vehicle_name: args.p_vehicle_name,
        category: args.p_category,
        details: args.p_details,
        service_date: args.p_service_date,
        status: 'New',
        created_at: '2026-12-07T08:00:00Z',
      };
      inserted.push({
        customer_id: args.p_customer_id,
        customer_name: args.p_customer_name,
        email: args.p_email,
        phone: args.p_phone,
        ...item,
      });
      return { data: { allowed: true, item }, error: null };
    },
    from: (table) => {
      let hasCustomerIdFilter = false;
      let isCountQuery = false;
      let usedHead = false;
      let lastInserted = null;
      const runQuery = () => {
        if (missingCustomerIdColumn && hasCustomerIdFilter) {
          // HTTP HEAD responses have no body, so PostgREST clients lose error.code.
          return { data: null, count: null, error: { code: usedHead ? undefined : '42703' } };
        }
        if (isCountQuery) {
          return { data: [], count: recentCount, error: null };
        }
        return { data: [], count: null, error: null };
      };
      const chain = {
        select: (_columns, opts) => {
          isCountQuery = opts?.count === 'exact';
          usedHead = Boolean(opts?.head);
          return chain;
        },
        eq: (column) => {
          if (table === 'inquiries_services' && column === 'customer_id') hasCustomerIdFilter = true;
          return chain;
        },
        gte: () => chain,
        limit: () => chain,
        ilike: () => chain,
        maybeSingle: async () => ({ data: customer, error: null }),
        single: async () => {
          if (missingCustomerIdColumn && lastInserted && 'customer_id' in lastInserted) {
            return { data: null, error: { code: 'PGRST204' } };
          }
          if (lastInserted) {
            inserted.push(lastInserted);
            return {
              data: {
                id: 'row-fallback-1',
                vehicle_name: lastInserted.vehicle_name,
                category: lastInserted.category,
                details: lastInserted.details,
                service_date: lastInserted.service_date,
                status: lastInserted.status,
                created_at: '2026-12-07T08:00:00Z',
              },
              error: null,
            };
          }
          return { data: null, error: null };
        },
        then: (resolve) => resolve(runQuery()),
        insert: (payload) => {
          lastInserted = payload;
          return chain;
        },
      };
      return chain;
    },
  });
}

test('rejects unauthenticated requests and missing server config on inquiries-services POST', async () => {
  const missingEnv = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', { method: 'POST', body: '{}' }),
    { env: {}, createClient: makeClient() },
  );
  assert.equal(missingEnv.status, 503);

  const noAuth = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', { method: 'POST', body: '{}' }),
    { env: validEnv, createClient: makeClient() },
  );
  assert.equal(noAuth.status, 401);
});

test('validates payload and returns created item from submit_inquiry_service RPC', async () => {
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
  assert.equal(ok.body.item.id, 'row-rpc-1');
  assert.equal(ok.body.item.vehicle_name, 'Toyota Fortuner GR-S');
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].customer_id, 'cust-1');
  assert.equal(inserted[0].customer_name, 'Aiko Sato');
  assert.equal(inserted[0].category, 'Service & repair');
  assert.equal(inserted[0].status, 'New');
});

test('falls back cleanly on POST when customer_id column is missing (PGRST204)', async () => {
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
  assert.equal(postRes.body.item.id, 'row-fallback-1');
  assert.equal(inserted.length, 1);
  assert.equal('customer_id' in inserted[0], false);
  assert.equal(inserted[0].email, 'aiko@example.com');
});

test('rate-limits excessive POSTs on RPC, fallback, and unverified fallback accounts', async () => {
  const rpcRateLimited = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({
        vehicleName: 'Toyota Vios',
        category: 'Car inquiry',
        details: 'Availability check',
      }),
    }),
    { env: validEnv, createClient: makeClient({ rpcAllowed: false }) },
  );
  assert.equal(rpcRateLimited.status, 429);

  const fallbackRateLimited = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({
        vehicleName: 'Toyota Vios',
        category: 'Car inquiry',
        details: 'Availability check',
      }),
    }),
    { env: validEnv, createClient: makeClient({ missingRpc: true, recentCount: 5 }) },
  );
  assert.equal(fallbackRateLimited.status, 429);

  const unverifiedFallback = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({
        vehicleName: 'Toyota Vios',
        category: 'Car inquiry',
        details: 'Availability check',
      }),
    }),
    {
      env: validEnv,
      createClient: makeClient({
        user: { id: 'u-unv', email: 'unverified@example.com', email_confirmed_at: null },
        customer: { id: 'c-unv', first_name: '', last_name: '', email: '', phone: '' },
        missingCustomerIdColumn: true,
      }),
    },
  );
  assert.equal(unverifiedFallback.status, 403);
});
