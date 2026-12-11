import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  handleInquiriesServicesPatch,
  handleInquiriesServicesPost,
} from '@/lib/handlers/inquiries-services';

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
};

function makeClient({
  user = { id: 'user-1', email: 'aiko@example.com', email_confirmed_at: '2026-12-01T00:00:00Z' },
  customer = { id: 'cust-1', first_name: 'Aiko', last_name: 'Sato', email: 'aiko@example.com', phone: '+63 900' },
  rpcAllowed = true,
  rpcError = null,
  inserted = [],
}: {
  user?: { id: string; email: string; email_confirmed_at: string } | null;
  customer?: Record<string, unknown> | null;
  rpcAllowed?: boolean;
  rpcError?: { code: string } | null;
  inserted?: Array<Record<string, unknown>>;
} = {}) {
  return (_url: string, key: string) => ({
    auth: {
      getUser: async () =>
        user && key === 'anon-key'
          ? { data: { user }, error: null }
          : { data: { user: null }, error: new Error('invalid token') },
    },
    rpc: async (_fn: string, args: Record<string, unknown>) => {
      if (rpcError) return { data: null, error: rpcError };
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
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: customer, error: null }),
        }),
      }),
    }),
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

  const inserted: Array<Record<string, unknown>> = [];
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
  const item = ok.body.item as Record<string, unknown>;
  assert.equal(item.id, 'row-rpc-1');
  assert.equal(item.vehicle_name, 'Toyota Fortuner GR-S');
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].customer_id, 'cust-1');
  assert.equal(inserted[0].customer_name, 'Aiko Sato');
  assert.equal(inserted[0].category, 'Service & repair');
  assert.equal(inserted[0].status, 'New');
});

test('rate-limits excessive POSTs and surfaces RPC failures cleanly', async () => {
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

  const rpcFailed = await handleInquiriesServicesPost(
    new Request('https://shop.example/api/inquiries-services', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({
        vehicleName: 'Toyota Vios',
        category: 'Car inquiry',
        details: 'Availability check',
      }),
    }),
    { env: validEnv, createClient: makeClient({ rpcError: { code: 'PGRST202' } }) },
  );
  assert.equal(rpcFailed.status, 500);
});

test('handleInquiriesServicesPatch cancels active owned inquiries and guards ownership and status', async () => {
  const rowId = '22222222-2222-4222-8222-222222222222';
  const makePatchClient =
    ({ updated = null, existing = null }: { updated?: Record<string, unknown> | null; existing?: Record<string, unknown> | null } = {}) =>
    (_url: string, key: string) => ({
      auth: {
        getUser: async () =>
          key === 'anon-key'
            ? { data: { user: { id: 'user-1', email: 'aiko@example.com' } }, error: null }
            : { data: { user: null }, error: new Error('invalid token') },
      },
      from: (table: string) => {
        let isUpdate = false;
        const chain = {
          update: () => {
            isUpdate = true;
            return chain;
          },
          select: () => chain,
          eq: () => chain,
          not: () => chain,
          maybeSingle: async () => {
            if (table === 'customers') return { data: { id: 'cust-1' }, error: null };
            return isUpdate ? { data: updated, error: null } : { data: existing, error: null };
          },
        };
        return chain;
      },
    });

  const patchReq = (body: Record<string, unknown>, auth = 'Bearer tok') =>
    new Request('https://shop.example/api/inquiries-services', {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        ...(auth ? { authorization: auth } : {}),
      },
      body: JSON.stringify(body),
    });

  const noAuth = await handleInquiriesServicesPatch(patchReq({ id: rowId }, ''), {
    env: validEnv,
    createClient: makePatchClient(),
  });
  assert.equal(noAuth.status, 401);

  const badId = await handleInquiriesServicesPatch(patchReq({ id: '123' }), {
    env: validEnv,
    createClient: makePatchClient(),
  });
  assert.equal(badId.status, 400);

  const missing = await handleInquiriesServicesPatch(patchReq({ id: rowId }), {
    env: validEnv,
    createClient: makePatchClient({ updated: null, existing: null }),
  });
  assert.equal(missing.status, 404);

  const alreadyDone = await handleInquiriesServicesPatch(patchReq({ id: rowId }), {
    env: validEnv,
    createClient: makePatchClient({ updated: null, existing: { id: rowId, status: 'Cancelled' } }),
  });
  assert.equal(alreadyDone.status, 409);

  const ok = await handleInquiriesServicesPatch(patchReq({ id: rowId }), {
    env: validEnv,
    createClient: makePatchClient({ updated: { id: rowId, status: 'Cancelled' } }),
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.id, rowId);
  assert.equal(ok.body.status, 'Cancelled');
});
