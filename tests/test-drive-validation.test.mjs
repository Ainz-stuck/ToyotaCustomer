import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTestDriveSubmission } from '../src/lib/test-drive-validation.mjs';

const validSubmission = {
  vehicleId: '4a9a64a1-7269-4cd7-8cb9-d6b206bb3aaa',
  variant: 'Not sure yet',
  date: '2027-01-15',
  time: '10:00 AM',
  firstName: 'Aiko',
  lastName: 'Sato',
  email: 'aiko@example.com',
  phone: '+63 900 000 0000',
  consent: true,
  turnstileToken: 'challenge-token',
};

test('accepts a complete valid test-drive submission', () => {
  assert.deepEqual(parseTestDriveSubmission(validSubmission), validSubmission);
});

test('rejects invalid dates, missing consent, and oversized challenge tokens', () => {
  assert.equal(parseTestDriveSubmission({ ...validSubmission, date: '2027-02-30' }), null);
  assert.equal(parseTestDriveSubmission({ ...validSubmission, consent: false }), null);
  assert.equal(parseTestDriveSubmission({ ...validSubmission, turnstileToken: 'x'.repeat(2049) }), null);
});
