function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

export function parseTestDriveSubmission(value) {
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
  if (!firstName || firstName.length > 100 || !lastName || lastName.length > 100) return null;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (!phone || phone.length > 40 || !turnstileToken || turnstileToken.length > 2048) return null;
  if (value.consent !== true) return null;

  return { vehicleId, variant, date, time, firstName, lastName, email, phone, consent: true, turnstileToken };
}
