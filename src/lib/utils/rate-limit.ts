import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

export function getTrustedVercelClientIp(headers: Headers): string | null {
  const vercelIp = headers.get('x-vercel-forwarded-for')?.trim();
  return vercelIp && isIP(vercelIp) ? vercelIp : null;
}

export function createTestDriveRateLimitHashes(
  email: string,
  ip: string,
  secret: string,
): { emailHash: string; ipHash: string } {
  const hash = (value: string) => createHmac('sha256', secret).update(value).digest('hex');
  return {
    emailHash: hash(`test-drive-email:${email.trim().toLowerCase()}`),
    ipHash: hash(`test-drive-ip:${ip}`),
  };
}
