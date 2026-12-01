// Site-wide settings. Override in .env.local, nothing here is data from the database.
export const DEALERSHIP_NAME = process.env.NEXT_PUBLIC_DEALERSHIP_NAME ?? 'Toyota Dealership';

// Test drive time slots offered on the booking form (comma-separated).
export const TEST_DRIVE_SLOTS: string[] = (process.env.NEXT_PUBLIC_TEST_DRIVE_SLOTS ?? '9:00 AM,10:00 AM,1:00 PM,3:00 PM')
  .split(',').map((s) => s.trim()).filter(Boolean);
