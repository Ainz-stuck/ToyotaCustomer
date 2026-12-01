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
  turnstileToken: string;
};

export function parseTestDriveSubmission(value: unknown): TestDriveSubmission | null;
