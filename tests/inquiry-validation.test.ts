import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INQUIRY_STATUSES, mapInquiryRow, normalizeInquiryServiceInput } from '@/lib/validators/inquiry';
import { canCustomerCancelStatus } from '@/lib/validators/test-drive';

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
    () =>
      normalizeInquiryServiceInput({
        vehicleName: 'Toyota Vios',
        category: 'Service & repair',
        details: 'PMS',
        serviceDate: '2026-02-30',
      }),
    /valid preferred date/,
  );
  assert.throws(
    () => normalizeInquiryServiceInput({ vehicleName: { bad: 1 }, category: 'Car inquiry', details: 'Hi' }),
    /string/,
  );
  assert.throws(
    () => normalizeInquiryServiceInput({ vehicleName: 'Toyota Vios', category: 'Car inquiry', details: ['Hi'] }),
    /string/,
  );
});

test('maps Supabase inquiries_services rows with defaults and date-only formatting', () => {
  const mapped = mapInquiryRow({
    id: 'inq-1',
    vehicle_name: '',
    category: 'Service & repair',
    details: 'Brake inspection',
    service_date: '2026-12-09',
    status: '',
    created_at: '2026-12-07T08:00:00Z',
  });
  assert.deepEqual(mapped, {
    id: 'inq-1',
    vehicle: 'General inquiry',
    category: 'Service & repair',
    details: 'Brake inspection',
    serviceDate: 'Dec 9',
    status: 'New',
    created: mapped.created,
  });
  assert.ok(mapped.created.length >= 5);
});

test('cancellation status eligibility allows active requests and blocks completed or cancelled', () => {
  assert.ok(INQUIRY_STATUSES.includes('Cancelled'));
  for (const activeStatus of ['New', 'Scheduled', 'Confirmed', 'Reschedule', 'In progress', 'Waiting parts']) {
    assert.equal(canCustomerCancelStatus(activeStatus), true);
  }
  for (const finalStatus of ['Completed', 'Cancelled', '', null, undefined]) {
    assert.equal(canCustomerCancelStatus(finalStatus), false);
  }
});
