import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  AUTH_EMAIL_INVALID_ERROR,
  AUTH_EMAIL_REQUIRED_ERROR,
  CONFIRM_PASSWORD_REQUIRED_ERROR,
  getAuthEmailError,
  getConfirmPasswordError,
  getNewPasswordError,
  getRegistrationPhoneError,
  getRequiredNameError,
  getSignInPasswordError,
  isValidRegistrationPassword,
  isValidRegistrationPhone,
  PASSWORD_MISMATCH_ERROR,
  PASSWORD_REQUIRED_ERROR,
  PHONE_REQUIRED_ERROR,
  REGISTRATION_PASSWORD_ERROR,
  REGISTRATION_PHONE_ERROR,
  SIGN_IN_PASSWORD_ERROR,
  validateRegistrationInput,
} from '@/lib/validators/registration';

test('isValidRegistrationPhone accepts strictly 11 numeric digits', () => {
  assert.equal(isValidRegistrationPhone('09171234567'), true);
  assert.equal(isValidRegistrationPhone(' 09171234567 '), true);

  for (const bad of [
    '',
    '0917123456',
    '091712345678',
    '+639171234567',
    '0917-123-4567',
    '0917 123 4567',
    '0917abc4567',
    null,
  ]) {
    assert.equal(isValidRegistrationPhone(bad), false);
  }
});

test('isValidRegistrationPassword requires 8+ alphanumeric characters with uppercase and digit', () => {
  assert.equal(isValidRegistrationPassword('Toyota2026'), true);
  assert.equal(isValidRegistrationPassword('1234567A'), true);

  for (const bad of [
    'Toy2026',
    'toyota2026',
    'ToyotaCars',
    'Toyota@2026',
    'Toyota 2026',
    'Toyota_2026',
    '',
    null,
  ]) {
    assert.equal(isValidRegistrationPassword(bad), false);
  }
});

test('validateRegistrationInput checks names, 11-digit phone, alphanumeric password, and confirmation', () => {
  assert.deepEqual(
    validateRegistrationInput({
      firstName: ' Aiko ',
      lastName: ' Sato ',
      phone: ' 09171234567 ',
      password: 'Toyota2026',
      confirmation: 'Toyota2026',
    }),
    {
      ok: true,
      firstName: 'Aiko',
      lastName: 'Sato',
      phone: '09171234567',
    },
  );

  assert.equal(
    validateRegistrationInput({
      firstName: '',
      lastName: 'Sato',
      phone: '09171234567',
      password: 'Toyota2026',
      confirmation: 'Toyota2026',
    }).ok,
    false,
  );
  assert.equal(
    validateRegistrationInput({
      firstName: 'Aiko',
      lastName: 'Sato',
      phone: '+639171234567',
      password: 'Toyota2026',
      confirmation: 'Toyota2026',
    }).ok,
    false,
  );
  assert.equal(
    validateRegistrationInput({
      firstName: 'Aiko',
      lastName: 'Sato',
      phone: '09171234567',
      password: 'Toyota!2026',
      confirmation: 'Toyota!2026',
    }).ok,
    false,
  );
  assert.equal(
    validateRegistrationInput({
      firstName: 'Aiko',
      lastName: 'Sato',
      phone: '09171234567',
      password: 'Toyota2026',
      confirmation: 'Toyota2027',
    }).ok,
    false,
  );
});

test('inline auth field helpers report required, invalid, and mismatch errors cleanly', () => {
  assert.equal(getRequiredNameError('   ', 'first name'), 'Enter your first name.');
  assert.equal(getRequiredNameError('Aiko', 'first name'), '');

  assert.equal(getAuthEmailError(''), AUTH_EMAIL_REQUIRED_ERROR);
  assert.equal(getAuthEmailError('not-an-email'), AUTH_EMAIL_INVALID_ERROR);
  assert.equal(getAuthEmailError('aiko@example.com'), '');

  assert.equal(getRegistrationPhoneError(''), PHONE_REQUIRED_ERROR);
  assert.equal(getRegistrationPhoneError('091712345'), REGISTRATION_PHONE_ERROR);
  assert.equal(getRegistrationPhoneError('09171234567'), '');

  assert.equal(getSignInPasswordError(''), PASSWORD_REQUIRED_ERROR);
  assert.equal(getSignInPasswordError('12345'), SIGN_IN_PASSWORD_ERROR);
  assert.equal(getSignInPasswordError('123456'), '');

  assert.equal(getNewPasswordError(''), PASSWORD_REQUIRED_ERROR);
  assert.equal(getNewPasswordError('toyota2026'), REGISTRATION_PASSWORD_ERROR);
  assert.equal(getNewPasswordError('Toyota!2026'), REGISTRATION_PASSWORD_ERROR);
  assert.equal(getNewPasswordError('Toyota2026'), '');

  assert.equal(getConfirmPasswordError('Toyota2026', ''), CONFIRM_PASSWORD_REQUIRED_ERROR);
  assert.equal(getConfirmPasswordError('Toyota2026', 'Toyota2025'), PASSWORD_MISMATCH_ERROR);
  assert.equal(getConfirmPasswordError('Toyota2026', 'Toyota2026'), '');
});

test('schema and hardening enforce registration phone, protected customer columns, and confirmed linking', async () => {
  for (const sqlPath of [
    '../supabase/schema.sql',
    '../supabase/migrations/20261211000000_hardening.sql',
  ]) {
    const sql = await readFile(new URL(sqlPath, import.meta.url), 'utf8');
    assert.match(sql, /create or replace function public\.handle_new_user[\s\S]*?\^\[0-9\]\{11\}\$/i);
    assert.match(
      sql,
      /create or replace function public\.protect_customer_columns[\s\S]*?new\.customer_type\s*:=\s*old\.customer_type[\s\S]*?\^\[0-9\]\{11\}\$/i,
    );
    assert.match(
      sql,
      /create or replace function public\.link_confirmed_user[\s\S]*?new\.email_confirmed_at is not null[\s\S]*?insert into public\.customers/i,
    );
  }
});
