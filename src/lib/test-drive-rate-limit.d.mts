export function getTrustedVercelClientIp(headers: Pick<Headers, 'get'>): string | null;
export function createTestDriveRateLimitHashes(
  email: string,
  ip: string,
  secret: string,
): { emailHash: string; ipHash: string };
