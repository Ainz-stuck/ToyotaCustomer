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

export function isUuid(value: unknown): value is string;
export function canCustomerCancelStatus(status: unknown): boolean;
export function isFutureSchedule(date: string, time: string, now?: Date): boolean;
export function parseTestDriveSubmission(value: unknown, now?: Date): TestDriveSubmission | null;
export function todayInManila(now?: Date): string;
export function parseBearerToken(authorization: string | null): { token: string | null; invalid: boolean };
export function readBoundedJson(request: Request): Promise<unknown>;
