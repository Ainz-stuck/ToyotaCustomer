import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEFAULT_TURNSTILE_DOMAINS, mergeTurnstileDomains, parseEnvFile, upsertEnvContent } from './env-helpers.mjs';

const CF_API = 'https://api.cloudflare.com/client/v4';
const VERCEL_API = 'https://api.vercel.com';

function readArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1].trim() : '';
}

function promptLine(question, hidden = false) {
  return new Promise((resolveInput, rejectInput) => {
    if (!process.stdin.isTTY) {
      rejectInput(new Error(`Missing ${question} in environment (non-interactive shell).`));
      return;
    }
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = Boolean(stdin.isRaw);
    if (hidden && stdin.setRawMode) stdin.setRawMode(true);
    stdin.resume();

    let value = '';
    const cleanup = () => {
      stdin.removeListener('data', onData);
      if (hidden && stdin.setRawMode) stdin.setRawMode(wasRaw);
      stdin.pause();
    };
    const onData = (chunk) => {
      for (const ch of chunk.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          process.stdout.write('\n');
          cleanup();
          resolveInput(value.trim());
          return;
        }
        if (ch === '\u0003') {
          process.stdout.write('\n');
          cleanup();
          rejectInput(new Error('Cancelled by user.'));
          return;
        }
        if (ch === '\u007f' || ch === '\b') {
          value = value.slice(0, -1);
          continue;
        }
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function cfRequest(token, path, init = {}) {
  const response = await fetch(`${CF_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const payload = await response.json();
  if (!response.ok || !payload.success) {
    const details = (payload.errors ?? []).map((e) => e.message).filter(Boolean).join('; ');
    throw new Error(`Cloudflare API failed (${response.status}): ${details || 'Unknown error'}`);
  }
  return payload.result;
}

async function resolveAccountAndWidget(cfToken, explicitAccountId, siteKey) {
  if (explicitAccountId) {
    const widget = await cfRequest(cfToken, `/accounts/${explicitAccountId}/challenges/widgets/${siteKey}`);
    return { accountId: explicitAccountId, widget };
  }
  const accounts = await cfRequest(cfToken, '/accounts?per_page=50');
  for (const account of accounts) {
    try {
      const widget = await cfRequest(cfToken, `/accounts/${account.id}/challenges/widgets/${siteKey}`);
      return { accountId: account.id, widget };
    } catch {
      // Widget belongs to another account; continue scanning.
    }
  }
  throw new Error(`Could not find Turnstile widget "${siteKey}" in any accessible Cloudflare account.`);
}

async function upsertVercelViaApi({ token, projectId, teamId, vars }) {
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}&upsert=true` : '?upsert=true';
  const response = await fetch(`${VERCEL_API}/v10/projects/${encodeURIComponent(projectId)}/env${query}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(vars),
  });
  const payload = await response.json();
  if (!response.ok || (payload.failed && payload.failed.length > 0)) {
    throw new Error(`Vercel API env sync failed (${response.status}).`);
  }
}

function runVercelCli(args, options = {}) {
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  return spawnSync(npxCmd, args, {
    ...options,
    shell: process.platform === 'win32',
  });
}

function upsertVercelViaCli(vars) {
  for (const item of vars) {
    const cliType = item.type === 'sensitive' ? 'secret' : 'config';
    const args = [
      '--yes',
      'vercel@latest',
      'env',
      'add',
      item.key,
      item.target.join(','),
      '--type',
      cliType,
      '--force',
      '--yes',
    ];
    const run = runVercelCli(args, { input: `${item.value}\n`, encoding: 'utf8' });
    if (run.status !== 0) {
      const reason = run.error?.message || run.stderr?.trim() || 'Ensure "npx vercel link" is configured and logged in.';
      throw new Error(`Vercel CLI failed syncing ${item.key}: ${reason}`);
    }
  }
}

async function main() {
  const envLocalPath = resolve(process.cwd(), '.env.local');
  const existingLocal = existsSync(envLocalPath) ? readFileSync(envLocalPath, 'utf8') : '';
  const localVars = parseEnvFile(existingLocal);

  const siteKey =
    readArg('--site-key') ||
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    localVars.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    (await promptLine('Turnstile Site Key (NEXT_PUBLIC_TURNSTILE_SITE_KEY): '));
  if (!siteKey) throw new Error('Turnstile Site Key is required.');

  const cfToken =
    process.env.CLOUDFLARE_API_TOKEN?.trim() ||
    (await promptLine('Cloudflare API Token (Turnstile:Edit): ', true));
  if (!cfToken) throw new Error('Cloudflare API Token is required.');

  const explicitAccountId = readArg('--account-id') || process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || '';
  const { accountId, widget } = await resolveAccountAndWidget(cfToken, explicitAccountId, siteKey);

  const nextDomains = mergeTurnstileDomains(widget.domains ?? [], DEFAULT_TURNSTILE_DOMAINS);
  await cfRequest(cfToken, `/accounts/${accountId}/challenges/widgets/${siteKey}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: widget.name,
      mode: widget.mode,
      domains: nextDomains,
    }),
  });
  console.log(`[sync:turnstile] Cloudflare widget domains verified: ${nextDomains.join(', ')}.`);

  const immediate = process.argv.includes('--immediate');
  const rotated = await cfRequest(cfToken, `/accounts/${accountId}/challenges/widgets/${siteKey}/rotate_secret`, {
    method: 'POST',
    body: JSON.stringify({ invalidate_immediately: immediate }),
  });
  const rotatedSecret = rotated?.secret;
  if (!rotatedSecret) throw new Error('Cloudflare did not return a rotated secret.');
  console.log(`[sync:turnstile] Rotated Turnstile secret (${immediate ? 'immediate' : '2h grace'}).`);

  let serviceRole = localVars.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  if (!serviceRole && process.stdin.isTTY) {
    serviceRole = await promptLine(
      'Optional Supabase service_role key for .env.local (Enter to skip): ',
      true,
    );
  }
  const updates = {
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: siteKey,
    TURNSTILE_SECRET_KEY: rotatedSecret,
    ...(serviceRole ? { SUPABASE_SERVICE_ROLE_KEY: serviceRole } : {}),
  };
  writeFileSync(envLocalPath, upsertEnvContent(existingLocal, updates), 'utf8');
  console.log('[sync:turnstile] Saved rotated keys to .env.local.');

  const localOnly = process.argv.includes('--local-only');
  if (!localOnly) {
    const vars = [
      { key: 'NEXT_PUBLIC_TURNSTILE_SITE_KEY', value: siteKey, type: 'encrypted', target: ['production', 'preview'] },
      { key: 'TURNSTILE_SECRET_KEY', value: rotatedSecret, type: 'sensitive', target: ['production', 'preview'] },
    ];
    const vercelToken = process.env.VERCEL_TOKEN?.trim();
    if (vercelToken) {
      const projectId = readArg('--project') || process.env.VERCEL_PROJECT_ID?.trim() || 'toyota-customer';
      const teamId = readArg('--team') || process.env.VERCEL_ORG_ID?.trim() || '';
      await upsertVercelViaApi({ token: vercelToken, projectId, teamId, vars });
    } else {
      upsertVercelViaCli(vars);
    }
    console.log('[sync:turnstile] Updated Vercel Production & Preview environment variables.');
  }

  if (!serviceRole) {
    console.warn('[sync:turnstile] Note: SUPABASE_SERVICE_ROLE_KEY is still missing in .env.local; live test drives on localhost require it.');
  }
  if (!localOnly && process.argv.includes('--deploy')) {
    const deploy = runVercelCli(['--yes', 'vercel@latest', 'deploy', '--prod', '--yes'], { stdio: 'inherit' });
    if (deploy.status !== 0) throw new Error('Vercel production deployment failed.');
  }
}

main().catch((error) => {
  console.error(`[sync:turnstile] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
