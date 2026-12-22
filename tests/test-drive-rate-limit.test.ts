import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  createTestDriveRateLimitHashes,
  getTrustedVercelClientIp,
} from '@/lib/utils/rate-limit';

test('uses only a valid Vercel client IP header', () => {
  assert.equal(getTrustedVercelClientIp(new Headers({ 'x-vercel-forwarded-for': '203.0.113.8' })), '203.0.113.8');
  assert.equal(getTrustedVercelClientIp(new Headers({ 'x-forwarded-for': '203.0.113.8, 10.0.0.1' })), null);
  assert.equal(getTrustedVercelClientIp(new Headers({ 'x-vercel-forwarded-for': 'spoofed' })), null);
  assert.equal(getTrustedVercelClientIp(new Headers({ 'x-forwarded-for': 'spoofed' })), null);
});

test('creates stable, private HMAC identifiers for email and IP', () => {
  const first = createTestDriveRateLimitHashes(' Dealer@Example.com ', '203.0.113.8', 'server-secret');
  const normalized = createTestDriveRateLimitHashes('dealer@example.com', '203.0.113.8', 'server-secret');
  const otherEmail = createTestDriveRateLimitHashes('other@example.com', '203.0.113.8', 'server-secret');

  assert.deepEqual(normalized, first);
  assert.notEqual(first.emailHash, otherEmail.emailHash);
  assert.match(first.emailHash, /^[0-9a-f]{64}$/);
  assert.match(first.ipHash, /^[0-9a-f]{64}$/);
  assert.doesNotMatch(first.emailHash, /dealer|example/i);
});

test('rate-limit SQL short-circuits throttled accounts before incrementing shared IP counts', async () => {
  for (const sqlPath of ['../supabase/schema.sql', '../supabase/rate-limit.sql']) {
    const sql = await readFile(new URL(sqlPath, import.meta.url), 'utf8');
    assert.match(
      sql,
      /returning request_count into v_email_count;[\s\S]*?if v_email_count > 3 then\s+return false;\s+end if;[\s\S]*?values \('ip'/i,
    );
  }
});
