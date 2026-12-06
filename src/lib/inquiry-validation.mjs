export const INQUIRY_CATEGORIES = ['Car inquiry', 'Service & repair'];
export const INQUIRY_STATUSES = ['New', 'In progress', 'Waiting parts', 'Completed'];

export function normalizeInquirySubject(value) {
  const subject = value.trim();
  if (!subject || [...subject].length > 120) {
    throw new Error('Subject must be between 1 and 120 characters.');
  }
  return subject;
}

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

/** Validate and normalize a customer inquiry or service request payload. */
export function normalizeInquiryServiceInput({ vehicleName, category, details, serviceDate = null }) {
  if (!INQUIRY_CATEGORIES.includes(category)) {
    throw new Error('Choose Car inquiry or Service & repair.');
  }
  const normalizedVehicle = String(vehicleName ?? '').trim() || 'General inquiry';
  if ([...normalizedVehicle].length > 120) {
    throw new Error('Vehicle must be 120 characters or fewer.');
  }
  const normalizedDetails = String(details ?? '').trim();
  if (!normalizedDetails || [...normalizedDetails].length > 4000) {
    throw new Error('Details must be between 1 and 4000 characters.');
  }
  const rawDate = serviceDate ? String(serviceDate).trim() : '';
  if (rawDate && !isIsoDate(rawDate)) {
    throw new Error('Enter a valid preferred date.');
  }
  return {
    vehicleName: normalizedVehicle,
    category,
    details: normalizedDetails,
    serviceDate: rawDate || null,
  };
}
