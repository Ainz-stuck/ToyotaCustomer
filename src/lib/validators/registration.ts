const PHONE_11_DIGITS_PATTERN = /^\d{11}$/;
const ALPHANUMERIC_PATTERN = /^[A-Za-z0-9]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const REGISTRATION_PHONE_ERROR = 'Enter an 11-digit phone number using digits (0–9) only.';
export const REGISTRATION_PASSWORD_ERROR =
  'Use 8 or more alphanumeric characters only (letters and numbers, with at least one uppercase letter and one number).';
export const SIGN_IN_PASSWORD_ERROR = 'Your password must contain at least 6 characters.';
export const PASSWORD_REQUIRED_ERROR = 'Enter your password.';
export const CONFIRM_PASSWORD_REQUIRED_ERROR = 'Confirm your password.';
export const PASSWORD_MISMATCH_ERROR = 'The passwords do not match.';
export const AUTH_EMAIL_REQUIRED_ERROR = 'Enter your email address.';
export const AUTH_EMAIL_INVALID_ERROR = 'Enter a valid email address.';
export const PHONE_REQUIRED_ERROR = 'Enter your 11-digit phone number.';
export const TERMS_REQUIRED_ERROR = 'Agree to the Terms & Conditions and Privacy Policy to continue.';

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

export function getRequiredNameError(value: string, label: string): string {
  return value.trim() ? '' : `Enter your ${label}.`;
}

export function getAuthEmailError(email: string): string {
  const clean = email.trim();
  if (!clean) return AUTH_EMAIL_REQUIRED_ERROR;
  return EMAIL_PATTERN.test(clean) ? '' : AUTH_EMAIL_INVALID_ERROR;
}

export function getRegistrationPhoneError(phone: string): string {
  const clean = phone.trim();
  if (!clean) return PHONE_REQUIRED_ERROR;
  return isValidRegistrationPhone(clean) ? '' : REGISTRATION_PHONE_ERROR;
}

export function getSignInPasswordError(password: string): string {
  if (!password) return PASSWORD_REQUIRED_ERROR;
  return password.length < 6 ? SIGN_IN_PASSWORD_ERROR : '';
}

export function getNewPasswordError(password: string): string {
  if (!password) return PASSWORD_REQUIRED_ERROR;
  return isValidRegistrationPassword(password) ? '' : REGISTRATION_PASSWORD_ERROR;
}

export function getConfirmPasswordError(password: string, confirmation: string): string {
  if (!confirmation) return CONFIRM_PASSWORD_REQUIRED_ERROR;
  return password === confirmation ? '' : PASSWORD_MISMATCH_ERROR;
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
    return { ok: false, error: PASSWORD_MISMATCH_ERROR };
  }
  return {
    ok: true,
    firstName: cleanFirst,
    lastName: cleanLast,
    phone: cleanPhone,
  };
}
