import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import {
  DEFAULT_TURNSTILE_DOMAINS,
  evaluateEnvState,
  mergeTurnstileDomains,
  parseEnvFile,
  upsertEnvContent,
} from '../scripts/env-helpers.mjs';

test('parseEnvFile and upsertEnvContent preserve comments and update keys cleanly', () => {
  const initial = '# Supabase config\nNEXT_PUBLIC_SUPABASE_URL="https://example.supabase.co"\nNEXT_PUBLIC_ADMIN_URL=\n';
  const parsed = parseEnvFile(initial);
  assert.equal(parsed.NEXT_PUBLIC_SUPABASE_URL, 'https://example.supabase.co');
  assert.equal(parsed.NEXT_PUBLIC_ADMIN_URL, '');

  const updated = upsertEnvContent(initial, {
    NEXT_PUBLIC_ADMIN_URL: 'https://admin.example.com',
    TURNSTILE_SECRET_KEY: 'secret-value',
  });
  assert.match(updated, /^# Supabase config/m);
  assert.match(updated, /^NEXT_PUBLIC_ADMIN_URL=https:\/\/admin\.example\.com$/m);
  assert.match(updated, /^TURNSTILE_SECRET_KEY=secret-value$/m);
});

test('evaluateEnvState distinguishes demo, incomplete live, and full live configs', () => {
  assert.deepEqual(evaluateEnvState({}), { mode: 'demo', missing: [] });

  assert.deepEqual(
    evaluateEnvState({
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
    }),
    {
      mode: 'incomplete',
      missing: ['SUPABASE_SERVICE_ROLE_KEY', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'],
    },
  );

  assert.deepEqual(
    evaluateEnvState({
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    }),
    {
      mode: 'incomplete',
      missing: [
        'NEXT_PUBLIC_SUPABASE_ANON_KEY',
        'SUPABASE_SERVICE_ROLE_KEY',
        'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
        'TURNSTILE_SECRET_KEY',
      ],
    },
  );

  assert.deepEqual(
    evaluateEnvState({
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
      SUPABASE_SERVICE_ROLE_KEY: 'service',
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'site',
      TURNSTILE_SECRET_KEY: 'secret',
    }),
    { mode: 'live', missing: [] },
  );
});

test('mergeTurnstileDomains deduplicates case-insensitively and enforces Cloudflare limit', () => {
  const merged = mergeTurnstileDomains(['Toyota-Customer.vercel.app', 'custom.example.com']);
  assert.deepEqual(merged, ['toyota-customer.vercel.app', 'custom.example.com', 'localhost', '127.0.0.1']);

  assert.throws(
    () => mergeTurnstileDomains(['d1.test', 'd2.test', 'd3.test', 'd4.test', 'd5.test', 'd6.test', 'd7.test', 'd8.test'], DEFAULT_TURNSTILE_DOMAINS),
    /at most 10 domains/i,
  );
});

test('check-env CLI exits 0 in demo mode and 1 on partial live config', () => {
  const scriptPath = resolve('scripts/check-env.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'toyota-env-check-'));
  const cleanEnv = { ...process.env };
  delete cleanEnv.NEXT_PUBLIC_SUPABASE_URL;
  delete cleanEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete cleanEnv.SUPABASE_SERVICE_ROLE_KEY;
  delete cleanEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  delete cleanEnv.TURNSTILE_SECRET_KEY;

  try {
    const demoRun = spawnSync(process.execPath, [scriptPath], { cwd: dir, env: cleanEnv, encoding: 'utf8' });
    assert.equal(demoRun.status, 0);
    assert.match(demoRun.stdout, /Demo mode active/i);

    writeFileSync(
      join(dir, '.env.local'),
      'NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=anon\n',
      'utf8',
    );
    const partialRun = spawnSync(process.execPath, [scriptPath], { cwd: dir, env: cleanEnv, encoding: 'utf8' });
    assert.equal(partialRun.status, 1);
    assert.match(partialRun.stderr, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.match(partialRun.stderr, /NEXT_PUBLIC_TURNSTILE_SITE_KEY/);
    assert.match(partialRun.stderr, /TURNSTILE_SECRET_KEY/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
