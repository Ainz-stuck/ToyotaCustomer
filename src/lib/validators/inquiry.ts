export const INQUIRY_CATEGORIES = ['Car inquiry', 'Service & repair'] as const;
export const INQUIRY_STATUSES = ['New', 'In progress', 'Waiting parts', 'Completed', 'Cancelled'] as const;

export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number];
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export type Inquiry = {
  id: string;
  vehicle: string;
  category: InquiryCategory;
  details: string;
  serviceDate: string;
  status: InquiryStatus | string;
  created: string;
};

export type InquiryInput = {
  vehicleName?: string | null;
  category: string;
  details: string;
  serviceDate?: string | null;
};

export type NormalizedInquiryInput = {
  vehicleName: string;
  category: InquiryCategory;
  details: string;
  serviceDate: string | null;
};

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

/** Validate and normalize a customer inquiry or service request payload. */
export function normalizeInquiryServiceInput(input: unknown): NormalizedInquiryInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Choose Car inquiry or Service & repair.');
  }
  const { vehicleName, category, details, serviceDate = null } = input as Record<string, unknown>;
  if (typeof category !== 'string' || !INQUIRY_CATEGORIES.includes(category as InquiryCategory)) {
    throw new Error('Choose Car inquiry or Service & repair.');
  }
  if (vehicleName != null && typeof vehicleName !== 'string') {
    throw new Error('Vehicle must be a string.');
  }
  if (typeof details !== 'string') {
    throw new Error('Details must be a string.');
  }
  if (serviceDate != null && typeof serviceDate !== 'string') {
    throw new Error('Enter a valid preferred date.');
  }
  const normalizedVehicle = String(vehicleName ?? '').trim() || 'General inquiry';
  if ([...normalizedVehicle].length > 120) {
    throw new Error('Vehicle must be 120 characters or fewer.');
  }
  const normalizedDetails = details.trim();
  if (!normalizedDetails || [...normalizedDetails].length > 4000) {
    throw new Error('Details must be between 1 and 4000 characters.');
  }
  const rawDate = serviceDate ? serviceDate.trim() : '';
  if (rawDate && !isIsoDate(rawDate)) {
    throw new Error('Enter a valid preferred date.');
  }
  return {
    vehicleName: normalizedVehicle,
    category: category as InquiryCategory,
    details: normalizedDetails,
    serviceDate: rawDate || null,
  };
}

/** Format an ISO date or timestamp into a short month/day label without UTC day shifts. */
export function formatInquiryDay(value: string): string {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Map a raw inquiries_services row to the UI Inquiry shape. */
export function mapInquiryRow(row: Record<string, unknown>): Inquiry {
  return {
    id: String(row.id ?? ''),
    vehicle: typeof row.vehicle_name === 'string' && row.vehicle_name ? row.vehicle_name : 'General inquiry',
    category: row.category === 'Service & repair' ? 'Service & repair' : 'Car inquiry',
    details: typeof row.details === 'string' ? row.details : '',
    serviceDate: typeof row.service_date === 'string' && row.service_date ? formatInquiryDay(row.service_date) : '',
    status: typeof row.status === 'string' && row.status ? row.status : 'New',
    created: formatInquiryDay(String(row.created_at ?? new Date().toISOString())),
  };
}
