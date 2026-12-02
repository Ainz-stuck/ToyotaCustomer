import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

export function getTrustedVercelClientIp(headers) {
  const vercelIp = headers.get('x-vercel-forwarded-for')?.trim();
  if (vercelIp && isIP(vercelIp)) return vercelIp;

  const forwardedIp = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwardedIp && isIP(forwardedIp) ? forwardedIp : null;
}

export function createTestDriveRateLimitHashes(email, ip, secret) {
  const hash = (value) => createHmac('sha256', secret).update(value).digest('hex');
  return {
    emailHash: hash(`test-drive-email:${email.trim().toLowerCase()}`),
    ipHash: hash(`test-drive-ip:${ip}`),
  };
}
