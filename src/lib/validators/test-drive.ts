export type TestDriveSubmission = {
  vehicleId: string;
  variant: string;
  date: string;
  time: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  consent: true;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

export function canCustomerCancelStatus(status: unknown): boolean {
  return typeof status === 'string' && status.length > 0 && status !== 'Completed' && status !== 'Cancelled';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function manilaNow(now: Date): Date {
  // The dealership's test-drive schedule uses Philippine time (UTC+8).
  return new Date(now.getTime() + 8 * 60 * 60 * 1000);
}

export function todayInManila(now = new Date()): string {
  return manilaNow(now).toISOString().slice(0, 10);
}

export function parseBearerToken(authorization: string | null): { token: string | null; invalid: boolean } {
  if (authorization === null) return { token: null, invalid: false };
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  return match ? { token: match[1], invalid: false } : { token: null, invalid: true };
}

export function isFutureSchedule(date: string, time: string, now = new Date()): boolean {
  const localNow = manilaNow(now);
  const today = localNow.toISOString().slice(0, 10);
  if (date > today) return true;
  if (date < today) return false;

  const match = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(time);
  if (!match) return false;
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  const requestedMinutes = hour * 60 + Number(match[2]);
  return requestedMinutes > localNow.getUTCHours() * 60 + localNow.getUTCMinutes();
}

export function parseTestDriveSubmission(value: unknown, now = new Date()): TestDriveSubmission | null {
  if (!isRecord(value)) return null;

  const fields = ['vehicleId', 'variant', 'date', 'time', 'firstName', 'lastName', 'email', 'phone'] as const;
  if (fields.some((field) => typeof value[field] !== 'string')) return null;

  const vehicleId = String(value.vehicleId).trim();
  const variant = String(value.variant).trim();
  const date = String(value.date).trim();
  const time = String(value.time).trim();
  const firstName = String(value.firstName).trim();
  const lastName = String(value.lastName).trim();
  const email = String(value.email).trim();
  const phone = String(value.phone).trim();

  if (!isUuid(vehicleId)) return null;
  if (!variant || variant.length > 100 || !isDate(date) || !time || time.length > 30) return null;
  if (!isFutureSchedule(date, time, now)) return null;
  if (!firstName || firstName.length > 100 || !lastName || lastName.length > 100) return null;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (!phone || phone.length > 40) return null;
  if (value.consent !== true) return null;

  return { vehicleId, variant, date, time, firstName, lastName, email, phone, consent: true };
}

const MAX_REQUEST_BYTES = 16 * 1024;

export async function readBoundedJson(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    throw new RangeError('Request body is too large.');
  }

  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Request body is missing.');

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // The size limit still applies if the client has already disconnected.
        }
        throw new RangeError('Request body is too large.');
      }
      chunks.push(value);
    }

    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } finally {
    reader.releaseLock();
  }
}
