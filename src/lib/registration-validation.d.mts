export function isValidRegistrationPhone(phone: unknown): boolean;
export function isValidRegistrationPassword(password: unknown): boolean;
export function validateRegistrationInput(input: {
  firstName: unknown;
  lastName: unknown;
  phone: unknown;
  password: unknown;
  confirmation: unknown;
}):
  | { ok: true; firstName: string; lastName: string; phone: string }
  | { ok: false; error: string };
