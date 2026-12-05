import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { evaluateEnvState, parseEnvFile } from './env-helpers.mjs';

const ENV_FILES_IN_ORDER = ['.env', '.env.development', '.env.local', '.env.development.local'];

function loadDevEnv(cwd = process.cwd()) {
  const merged = {};
  for (const filename of ENV_FILES_IN_ORDER) {
    const fullPath = resolve(cwd, filename);
    if (!existsSync(fullPath)) continue;
    Object.assign(merged, parseEnvFile(readFileSync(fullPath, 'utf8')));
  }
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && value !== '') merged[key] = value;
  }
  return merged;
}

const state = evaluateEnvState(loadDevEnv());

if (state.mode === 'demo') {
  console.log('[env-check] Demo mode active (browser-only sample data).');
} else if (state.mode === 'live') {
  console.log('[env-check] Live mode configuration complete.');
} else {
  console.error(
    `[env-check] Incomplete live configuration. Missing: ${state.missing.join(', ')}.`,
  );
  console.error(
    '[env-check] Run "npm run sync:turnstile" (and copy SUPABASE_SERVICE_ROLE_KEY from Supabase -> Settings -> API into .env.local), or clear NEXT_PUBLIC_SUPABASE_* in .env.local for demo mode.',
  );
  process.exitCode = 1;
}
