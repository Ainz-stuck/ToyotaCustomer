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

export function parseTestDriveSubmission(value: unknown, now?: Date): TestDriveSubmission | null;
export function todayInManila(now?: Date): string;
export function parseBearerToken(authorization: string | null): { token: string | null; invalid: boolean };
export function isValidTurnstileResponse(
  challenge: { success?: unknown; hostname?: unknown } | null | undefined,
  hostname: string,
): boolean;
export function readBoundedJson(request: Request): Promise<unknown>;
