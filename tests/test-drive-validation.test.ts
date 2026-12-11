import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  parseBearerToken,
  parseTestDriveSubmission,
  readBoundedJson,
  todayInManila,
} from '@/lib/validators/test-drive';

const now = new Date('2026-12-02T03:12:41.738Z');
const validSubmission = {
  vehicleId: '4a9a64a1-7269-4cd7-8cb9-d6b206bb3aaa',
  variant: 'Not sure yet',
  date: '2026-12-03',
  time: '10:00 AM',
  firstName: 'Aiko',
  lastName: 'Sato',
  email: 'aiko@example.com',
  phone: '+63 900 000 0000',
  consent: true as const,
};

test('accepts a complete valid test-drive submission', () => {
  assert.deepEqual(parseTestDriveSubmission(validSubmission, now), validSubmission);
});

test('rejects invalid dates, missing consent, and oversized phone numbers', () => {
  assert.equal(parseTestDriveSubmission({ ...validSubmission, date: '2026-02-30' }, now), null);
  assert.equal(parseTestDriveSubmission({ ...validSubmission, consent: false }, now), null);
  assert.equal(parseTestDriveSubmission({ ...validSubmission, phone: '1'.repeat(41) }, now), null);
});

test('rejects past dates and elapsed time slots in Manila time', () => {
  assert.equal(parseTestDriveSubmission({ ...validSubmission, date: '2026-12-01' }, now), null);
  assert.equal(parseTestDriveSubmission({ ...validSubmission, date: todayInManila(now), time: '10:00 AM' }, now), null);
});

test('reads bounded JSON and rejects oversized request bodies', async () => {
  const validRequest = new Request('https://example.test', {
    method: 'POST',
    body: JSON.stringify({ ok: true }),
  });
  assert.deepEqual(await readBoundedJson(validRequest), { ok: true });

  const oversizedRequest = new Request('https://example.test', {
    method: 'POST',
    body: JSON.stringify({ payload: 'x'.repeat(20 * 1024) }),
  });
  await assert.rejects(readBoundedJson(oversizedRequest), RangeError);
});

test('parses bearer headers and rejects non-bearer schemes', () => {
  assert.deepEqual(parseBearerToken(null), { token: null, invalid: false });
  assert.deepEqual(parseBearerToken('Bearer valid-token'), { token: 'valid-token', invalid: false });
  assert.equal(parseBearerToken('Basic invalid-token').invalid, true);
});

test('fresh and upgrade schemas remove legacy inquiries and enforce inquiries_services RPC security', async () => {
  const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  const hardening = await readFile(
    new URL('../supabase/migrations/20261211000000_hardening.sql', import.meta.url),
    'utf8',
  );
  const lineup = await readFile(new URL('../supabase/toyota-lineup.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(schema, /create table public\.inquiries\b/i);
  assert.doesNotMatch(schema, /create_customer_inquiry/i);
  assert.match(hardening, /drop function if exists public\.create_customer_inquiry/i);
  assert.match(schema, /vehicles_price_nonnegative/i);
  assert.match(hardening, /vehicles_price_nonnegative/i);
  assert.match(hardening, /grant select \(variant_details\) on public\.vehicles to anon/i);
  assert.match(schema, /staff_email_lower_key on public\.staff \(lower\(email\)\)/i);
  assert.match(hardening, /staff_email_lower_key on public\.staff \(lower\(email\)\)/i);
  assert.match(lineup, /vehicles_catalog_source_check/i);
  assert.match(lineup, /vehicles_spec_source_check/i);
  assert.match(lineup, /spec_source = coalesce\(v\.spec_source, l\.catalog_source\)/i);
  assert.doesNotMatch(lineup, /and v\.trim_level is null/i);
  const inquiriesServices = await readFile(new URL('../supabase/inquiries-services.sql', import.meta.url), 'utf8');
  for (const sql of [schema, inquiriesServices]) {
    assert.match(
      sql,
      /create or replace function public\.submit_inquiry_service[\s\S]*?returns jsonb[\s\S]*?security invoker[\s\S]*?pg_advisory_xact_lock/i,
    );
    assert.match(sql, /grant execute on function public\.submit_inquiry_service\([^)]+\) to service_role/i);
    assert.match(sql, /inquiries_services_email_lower_idx/i);
    assert.match(sql, /inquiries_services_status_check/i);
    assert.match(
      sql,
      /create policy "inquiries services read"\s+on public\.inquiries_services[\s\S]*?my_customer_id\(\)/i,
    );
    assert.match(sql, /create policy "staff insert inquiries services"\s+on public\.inquiries_services/i);
    assert.match(sql, /revoke all on table public\.inquiries_services from anon/i);
    assert.match(sql, /grant select, insert, update, delete on table public\.inquiries_services to authenticated/i);
  }
  assert.match(schema, /activity_log_created_at_idx/i);
  assert.match(hardening, /activity_log_created_at_idx/i);
  assert.match(schema, /jsonb_array_length\(variant_details\) > 0\) desc/i);
  assert.match(hardening, /jsonb_array_length\(variant_details\) > 0\) desc/i);
  assert.match(lineup, /jsonb_array_length\(variant_details\) > 0\) desc/i);
  assert.match(schema, /v_uid uuid := \(select auth\.uid\(\)\)/i);
  assert.match(hardening, /v_uid uuid := \(select auth\.uid\(\)\)/i);
  assert.match(hardening, /inquiries_services_status_check/i);
  assert.match(
    schema,
    /alter publication supabase_realtime add table public\.vehicles, public\.test_drives, public\.inquiries_services, public\.notifications/i,
  );
  assert.match(hardening, /array\['vehicles', 'test_drives', 'inquiries_services', 'notifications'\]/i);
  assert.doesNotMatch(schema, /create_customer_inquiry_service/i);
  assert.match(inquiriesServices, /drop function if exists public\.create_customer_inquiry_service/i);
});
