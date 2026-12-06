import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeInquiryServiceInput } from '../src/lib/inquiry-validation.mjs';

test('validates inquiries & services payloads matching Admin schema', () => {
  assert.deepEqual(
    normalizeInquiryServiceInput({
      vehicleName: '  Toyota Vios  ',
      category: 'Car inquiry',
      details: '  Requesting downpayment computation.  ',
      serviceDate: '',
    }),
    {
      vehicleName: 'Toyota Vios',
      category: 'Car inquiry',
      details: 'Requesting downpayment computation.',
      serviceDate: null,
    },
  );

  assert.deepEqual(
    normalizeInquiryServiceInput({
      vehicleName: '',
      category: 'Service & repair',
      details: 'Brake pad inspection and PMS.',
      serviceDate: '2026-12-15',
    }),
    {
      vehicleName: 'General inquiry',
      category: 'Service & repair',
      details: 'Brake pad inspection and PMS.',
      serviceDate: '2026-12-15',
    },
  );

  assert.throws(
    () => normalizeInquiryServiceInput({ vehicleName: 'Toyota Vios', category: 'Other', details: 'Hi' }),
    /Car inquiry or Service & repair/,
  );
  assert.throws(
    () => normalizeInquiryServiceInput({ vehicleName: 'Toyota Vios', category: 'Car inquiry', details: '   ' }),
    /1 and 4000 characters/,
  );
  assert.throws(
    () => normalizeInquiryServiceInput({ vehicleName: 'Toyota Vios', category: 'Service & repair', details: 'PMS', serviceDate: '2026-02-30' }),
    /valid preferred date/,
  );
});
