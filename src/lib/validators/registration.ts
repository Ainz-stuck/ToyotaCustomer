const PHONE_11_DIGITS_PATTERN = /^\d{11}$/;
const ALPHANUMERIC_PATTERN = /^[A-Za-z0-9]+$/;

export const REGISTRATION_PHONE_ERROR = 'Enter an 11-digit phone number using digits (0–9) only.';
export const REGISTRATION_PASSWORD_ERROR =
  'Use 8 or more alphanumeric characters only (letters and numbers, with at least one uppercase letter and one number).';

export function isValidRegistrationPhone(phone: unknown): boolean {
  return typeof phone === 'string' && PHONE_11_DIGITS_PATTERN.test(phone.trim());
}

export function isValidRegistrationPassword(password: unknown): boolean {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    ALPHANUMERIC_PATTERN.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export function validateRegistrationInput({
  firstName,
  lastName,
  phone,
  password,
  confirmation,
}: {
  firstName: unknown;
  lastName: unknown;
  phone: unknown;
  password: unknown;
  confirmation: unknown;
}):
  | { ok: true; firstName: string; lastName: string; phone: string }
  | { ok: false; error: string } {
  const cleanFirst = typeof firstName === 'string' ? firstName.trim() : '';
  const cleanLast = typeof lastName === 'string' ? lastName.trim() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

  if (!cleanFirst || !cleanLast) {
    return { ok: false, error: 'Enter your first and last name.' };
  }
  if (!isValidRegistrationPhone(cleanPhone)) {
    return { ok: false, error: REGISTRATION_PHONE_ERROR };
  }
  if (!isValidRegistrationPassword(password)) {
    return { ok: false, error: REGISTRATION_PASSWORD_ERROR };
  }
  if (password !== confirmation) {
    return { ok: false, error: 'The passwords do not match.' };
  }
  return {
    ok: true,
    firstName: cleanFirst,
    lastName: cleanLast,
    phone: cleanPhone,
  };
}
