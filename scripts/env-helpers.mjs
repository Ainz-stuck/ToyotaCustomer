import { getSupabaseConfig } from '../src/lib/supabase-config.mjs';

export const REQUIRED_LIVE_KEYS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
  'TURNSTILE_SECRET_KEY',
];

export const DEFAULT_TURNSTILE_DOMAINS = [
  'toyota-customer.vercel.app',
  'localhost',
  '127.0.0.1',
];

const MAX_TURNSTILE_DOMAINS = 10;

/** Parse KEY=VALUE lines from an env file while ignoring comments and blank lines. */
export function parseEnvFile(content) {
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    result[match[1]] = value;
  }
  return result;
}

/** Update or append env entries while preserving unrelated lines and line endings. */
export function upsertEnvContent(content, updates) {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const remaining = new Map(Object.entries(updates));
  const lines = content ? content.split(/\r?\n/) : [];

  const updatedLines = lines.map((rawLine) => {
    const match = /^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)\s*=.*$/.exec(rawLine);
    if (!match || !remaining.has(match[2])) return rawLine;
    const nextValue = remaining.get(match[2]);
    remaining.delete(match[2]);
    return `${match[1]}${match[2]}=${nextValue}`;
  });

  if (updatedLines.length > 0 && updatedLines[updatedLines.length - 1] === '' && remaining.size > 0) {
    updatedLines.pop();
  }
  for (const [key, value] of remaining) {
    updatedLines.push(`${key}=${value}`);
  }
  return `${updatedLines.join(eol)}${eol}`;
}

/** Determine whether the resolved environment represents demo, live, or incomplete setup. */
export function evaluateEnvState(env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

  let hasLiveSupabase = false;
  try {
    hasLiveSupabase = getSupabaseConfig(url, anonKey) !== null;
  } catch {
    const missing = REQUIRED_LIVE_KEYS.filter((key) => !env[key]?.trim());
    return { mode: 'incomplete', missing };
  }

  if (!hasLiveSupabase) {
    return { mode: 'demo', missing: [] };
  }

  const missing = REQUIRED_LIVE_KEYS.filter((key) => !env[key]?.trim());
  return missing.length === 0
    ? { mode: 'live', missing: [] }
    : { mode: 'incomplete', missing };
}

/** Merge required hostnames with existing widget domains inside Cloudflare's 10-domain cap. */
export function mergeTurnstileDomains(existingDomains, requiredDomains = DEFAULT_TURNSTILE_DOMAINS) {
  const merged = [];
  const seen = new Set();
  for (const domain of [...existingDomains, ...requiredDomains]) {
    const normalized = String(domain).trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    merged.push(normalized);
  }
  if (merged.length > MAX_TURNSTILE_DOMAINS) {
    throw new Error(
      `Turnstile allows at most ${MAX_TURNSTILE_DOMAINS} domains per widget (would need ${merged.length}).`,
    );
  }
  return merged;
}
