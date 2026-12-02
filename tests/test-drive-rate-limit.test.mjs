import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createTestDriveRateLimitHashes,
  getTrustedVercelClientIp,
} from '../src/lib/test-drive-rate-limit.mjs';

test('uses only a valid Vercel client IP header', () => {
  assert.equal(getTrustedVercelClientIp(new Headers({ 'x-vercel-forwarded-for': '203.0.113.8' })), '203.0.113.8');
  assert.equal(getTrustedVercelClientIp(new Headers({ 'x-forwarded-for': '203.0.113.8, 10.0.0.1' })), '203.0.113.8');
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
