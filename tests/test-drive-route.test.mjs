import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleTestDrivePost } from '../src/lib/test-drive-handler.mjs';

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
  NODE_ENV: 'test',
};

const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
const validBody = {
  vehicleId: '4a9a64a1-7269-4cd7-8cb9-d6b206bb3aaa',
  variant: '1.3 XLE CVT',
  date: futureDate,
  time: '10:00 AM',
  firstName: 'Aiko',
  lastName: 'Sato',
  email: 'aiko@example.com',
  phone: '+63 900 000 0000',
  consent: true,
};

const authHeaders = { authorization: 'Bearer tok' };

function makeRequest(body, headers = {}) {
  return new Request('https://shop.example/api/test-drive', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function makeSupabaseMock({
  user = { id: 'u1' },
  customer = { id: 'cust-1' },
  vehicle = { id: validBody.vehicleId, model: 'Vios', year: 2026, variant_details: [{ name: '1.3 XLE CVT' }] },
  missingVariantDetailsColumn = false,
  trims = [],
  rateLimitAllowed = true,
  inserted = [],
} = {}) {
  return (_url, key) => ({
    auth: {
      getUser: async () => (user && key === 'anon-key' ? { data: { user }, error: null } : { data: { user: null }, error: new Error('bad') }),
    },
    rpc: async () => ({ data: rateLimitAllowed, error: null }),
    from: (table) => {
      let selected = '';
      const chain = {
        select: (columns = '') => {
          selected = String(columns);
          return chain;
        },
        eq: () => chain,
        in: () => chain,
        maybeSingle: async () => {
          if (table === 'customers') return { data: customer, error: null };
          if (table === 'vehicles') {
            if (missingVariantDetailsColumn && selected.includes('variant_details')) {
              return { data: null, error: { code: '42703' } };
            }
            return { data: vehicle, error: null };
          }
          return { data: null, error: null };
        },
        then: (resolve) => resolve({ data: table === 'vehicles' ? trims : null, error: null }),
        insert: async (row) => {
          inserted.push(row);
          return { error: null };
        },
      };
      return chain;
    },
  });
}

test('returns 503 when server environment keys are missing', async () => {
  const res = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: {},
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock(),
  });
  assert.equal(res.status, 503);
});

test('rejects unconfigured time slot with 400', async () => {
  const res = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: validEnv,
    allowedSlots: ['9:00 AM'],
    createClient: makeSupabaseMock(),
  });
  assert.equal(res.status, 400);
});

test('rejects unauthenticated requests with 401', async () => {
  const res = await handleTestDrivePost(makeRequest(validBody), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock(),
  });
  assert.equal(res.status, 401);
});

test('accepts a valid JSONB variant_details selection and inserts test drive', async () => {
  const inserted = [];
  const res = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock({ inserted }),
  });
  assert.equal(res.status, 201);
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].customer_id, 'cust-1');
  assert.equal(inserted[0].variant, '1.3 XLE CVT');
  assert.equal(inserted[0].vehicle_name, 'Vios');
});

test('rejects invalid variants, unlinked customer profiles, and rate limits', async () => {
  const badVariant = await handleTestDrivePost(makeRequest({ ...validBody, variant: 'Unknown Trim' }, authHeaders), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock(),
  });
  assert.equal(badVariant.status, 400);

  const unlinked = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock({ user: { id: 'u1' }, customer: null }),
  });
  assert.equal(unlinked.status, 409);

  const throttled = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock({ rateLimitAllowed: false }),
  });
  assert.equal(throttled.status, 429);
});

test('falls back to trim_level lookup when variant_details column is missing (42703)', async () => {
  const inserted = [];
  const res = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock({
      missingVariantDetailsColumn: true,
      vehicle: { id: validBody.vehicleId, model: 'Vios', year: 2026 },
      trims: [{ trim_level: '1.3 XLE CVT' }],
      inserted,
    }),
  });
  assert.equal(res.status, 201);
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].variant, '1.3 XLE CVT');
});
