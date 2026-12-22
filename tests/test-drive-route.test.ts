import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleTestDrivePatch, handleTestDrivePost } from '@/lib/handlers/test-drive';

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

const authHeaders: Record<string, string> = { authorization: 'Bearer tok' };

function makeRequest(body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return new Request('https://shop.example/api/test-drive', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function makeSupabaseMock({
  user = { id: 'u1', email: 'auth-customer@example.com' },
  customer = { id: 'cust-1' },
  vehicle = { id: validBody.vehicleId, model: 'Vios', year: 2026, variant_details: [{ name: '1.3 XLE CVT' }] },
  missingVariantDetailsColumn = false,
  trims = [],
  rateLimitAllowed = true,
  inserted = [],
  rpcCalls = [],
  onTrimQuery,
}: {
  user?: { id: string; email?: string } | null;
  customer?: Record<string, unknown> | null;
  vehicle?: Record<string, unknown> | null;
  missingVariantDetailsColumn?: boolean;
  trims?: Array<{ trim_level: string }>;
  rateLimitAllowed?: boolean;
  inserted?: Array<Record<string, unknown>>;
  rpcCalls?: Array<{ fn: string; args: Record<string, unknown> }>;
  onTrimQuery?: () => void;
} = {}) {
  return (_url: string, key: string) => ({
    auth: {
      getUser: async () =>
        user && key === 'anon-key'
          ? { data: { user }, error: null }
          : { data: { user: null }, error: new Error('bad') },
    },
    rpc: async (fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      return { data: rateLimitAllowed, error: null };
    },
    from: (table: string) => {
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
        then: (resolve: (value: { data: unknown; error: null }) => unknown) => {
          if (table === 'vehicles' && selected === 'trim_level') onTrimQuery?.();
          return resolve({ data: table === 'vehicles' ? trims : null, error: null });
        },
        insert: async (row: Record<string, unknown>) => {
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

test('accepts a valid JSONB variant_details selection without an extra trim_level query', async () => {
  const inserted: Array<Record<string, unknown>> = [];
  let trimQueries = 0;
  const res = await handleTestDrivePost(makeRequest(validBody, authHeaders), {
    env: validEnv,
    allowedSlots: ['10:00 AM'],
    createClient: makeSupabaseMock({ inserted, onTrimQuery: () => { trimQueries += 1; } }),
  });
  assert.equal(res.status, 201);
  assert.equal(trimQueries, 0);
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
  const inserted: Array<Record<string, unknown>> = [];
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

test('rate-limits test drives by authenticated account rather than untrusted form email', async () => {
  const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const createClient = makeSupabaseMock({
    user: { id: 'u1', email: 'real-account@example.com' },
    rpcCalls,
  });

  const first = await handleTestDrivePost(
    makeRequest({ ...validBody, email: 'spoofed-one@example.com' }, authHeaders),
    { env: validEnv, allowedSlots: ['10:00 AM'], createClient },
  );
  const second = await handleTestDrivePost(
    makeRequest({ ...validBody, email: 'victim@example.com' }, authHeaders),
    { env: validEnv, allowedSlots: ['10:00 AM'], createClient },
  );

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(rpcCalls.length, 2);
  assert.equal(rpcCalls[0].args.p_email_hash, rpcCalls[1].args.p_email_hash);
});

test('handleTestDrivePatch cancels active owned test drives and blocks invalid, missing, or final rows', async () => {
  const driveId = '11111111-1111-4111-8111-111111111111';
  const makePatchClient =
    ({ updated = null, existing = null }: { updated?: Record<string, unknown> | null; existing?: Record<string, unknown> | null } = {}) =>
    (_url: string, key: string) => ({
      auth: {
        getUser: async () =>
          key === 'anon-key' ? { data: { user: { id: 'u1' } }, error: null } : { data: { user: null }, error: null },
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

  const patchReq = (body: Record<string, unknown>, headers: Record<string, string> = authHeaders) =>
    new Request('https://shop.example/api/test-drive', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });

  const noAuth = await handleTestDrivePatch(patchReq({ id: driveId }, {}), {
    env: validEnv,
    createClient: makePatchClient(),
  });
  assert.equal(noAuth.status, 401);

  const badId = await handleTestDrivePatch(patchReq({ id: 'not-a-uuid' }), {
    env: validEnv,
    createClient: makePatchClient(),
  });
  assert.equal(badId.status, 400);

  const notFound = await handleTestDrivePatch(patchReq({ id: driveId }), {
    env: validEnv,
    createClient: makePatchClient({ updated: null, existing: null }),
  });
  assert.equal(notFound.status, 404);

  const alreadyFinal = await handleTestDrivePatch(patchReq({ id: driveId }), {
    env: validEnv,
    createClient: makePatchClient({ updated: null, existing: { id: driveId, status: 'Completed' } }),
  });
  assert.equal(alreadyFinal.status, 409);

  const cancelled = await handleTestDrivePatch(patchReq({ id: driveId }), {
    env: validEnv,
    createClient: makePatchClient({ updated: { id: driveId, status: 'Cancelled' } }),
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.status, 'Cancelled');
});
