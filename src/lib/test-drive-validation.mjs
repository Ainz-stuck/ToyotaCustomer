function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function manilaNow(now) {
  // The dealership's test-drive schedule uses Philippine time (UTC+8).
  return new Date(now.getTime() + 8 * 60 * 60 * 1000);
}

export function todayInManila(now = new Date()) {
  return manilaNow(now).toISOString().slice(0, 10);
}

export function parseBearerToken(authorization) {
  if (authorization === null) return { token: null, invalid: false };
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  return match
    ? { token: match[1], invalid: false }
    : { token: null, invalid: true };
}

export function isValidTurnstileResponse(challenge, hostname) {
  return challenge?.success === true
    && typeof challenge.hostname === 'string'
    && challenge.hostname.toLowerCase() === hostname.toLowerCase();
}

function isFutureSchedule(date, time, now) {
  const localNow = manilaNow(now);
  const today = localNow.toISOString().slice(0, 10);
  if (date > today) return true;
  if (date < today) return false;

  const match = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(time);
  if (!match) return false;
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  const requestedMinutes = hour * 60 + Number(match[2]);
  return requestedMinutes > localNow.getUTCHours() * 60 + localNow.getUTCMinutes();
}

export function parseTestDriveSubmission(value, now = new Date()) {
  if (!isRecord(value)) return null;

  const fields = ['vehicleId', 'variant', 'date', 'time', 'firstName', 'lastName', 'email', 'phone', 'turnstileToken'];
  if (fields.some((field) => typeof value[field] !== 'string')) return null;

  const vehicleId = value.vehicleId.trim();
  const variant = value.variant.trim();
  const date = value.date.trim();
  const time = value.time.trim();
  const firstName = value.firstName.trim();
  const lastName = value.lastName.trim();
  const email = value.email.trim();
  const phone = value.phone.trim();
  const turnstileToken = value.turnstileToken.trim();

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(vehicleId)) return null;
  if (!variant || variant.length > 100 || !isDate(date) || !time || time.length > 30) return null;
  if (!isFutureSchedule(date, time, now)) return null;
  if (!firstName || firstName.length > 100 || !lastName || lastName.length > 100) return null;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (!phone || phone.length > 40 || !turnstileToken || turnstileToken.length > 2048) return null;
  if (value.consent !== true) return null;

  return { vehicleId, variant, date, time, firstName, lastName, email, phone, consent: true, turnstileToken };
}

const MAX_REQUEST_BYTES = 16 * 1024;

export async function readBoundedJson(request) {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    throw new RangeError('Request body is too large.');
  }

  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Request body is missing.');

  const chunks = [];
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
