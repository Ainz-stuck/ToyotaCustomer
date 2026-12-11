import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  isValidRegistrationPassword,
  isValidRegistrationPhone,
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

test('schema and hardening handle_new_user validate 11-digit registration phone metadata', async () => {
  for (const sqlPath of [
    '../supabase/schema.sql',
    '../supabase/migrations/20261211000000_hardening.sql',
  ]) {
    const sql = await readFile(new URL(sqlPath, import.meta.url), 'utf8');
    assert.match(sql, /create or replace function public\.handle_new_user[\s\S]*?\^\[0-9\]\{11\}\$/i);
  }
});
