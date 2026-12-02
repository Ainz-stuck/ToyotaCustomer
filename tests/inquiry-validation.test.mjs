import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeInquirySubject } from '../src/lib/inquiry-validation.mjs';

test('trims valid inquiry subjects and rejects blank or oversized values', () => {
  assert.equal(normalizeInquirySubject('  Vehicle availability  '), 'Vehicle availability');
  assert.equal(normalizeInquirySubject('🚗'.repeat(120)), '🚗'.repeat(120));
  assert.throws(() => normalizeInquirySubject('   '), /1 and 120 characters/);
  assert.throws(() => normalizeInquirySubject('🚗'.repeat(121)), /1 and 120 characters/);
});
