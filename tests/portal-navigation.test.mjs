import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createPortalHistory,
  getBackTargetLabel,
  jumpPortalHistory,
  pushPortalEntry,
  sanitizePortalHistoryOnLogout,
  updateCurrentPortalEntry,
} from '../src/lib/portal-navigation.mjs';

test('portal history pushes, deduplicates consecutive entries, truncates forward branch, and steps back', () => {
  let history = createPortalHistory();
  assert.equal(history.index, 0);
  assert.equal(history.entries[0].page, 'home');

  history = pushPortalEntry(history, { page: 'vehicles', catalogCategory: 'SUV' });
  history = pushPortalEntry(history, { page: 'vehicles', catalogCategory: 'SUV' });
  assert.equal(history.entries.length, 2);

  history = pushPortalEntry(history, {
    page: 'details',
    selectedId: 'fortuner',
    selectedVariant: '2.8 LTD 4x4 AT',
    catalogCategory: 'SUV',
  });
  history = pushPortalEntry(history, {
    page: 'test-drive',
    selectedId: 'fortuner',
    selectedVariant: '2.8 LTD 4x4 AT',
    catalogCategory: 'SUV',
  });
  assert.equal(history.index, 3);

  const backOnce = jumpPortalHistory(history, history.index - 1);
  assert.equal(backOnce.index, 2);
  assert.equal(backOnce.entries[backOnce.index].page, 'details');
  assert.equal(backOnce.entries[backOnce.index].selectedVariant, '2.8 LTD 4x4 AT');

  // Navigating forward from an earlier index discards stale forward entries.
  const branched = pushPortalEntry(backOnce, { page: 'inquiries', inquiryVehicle: 'Toyota Fortuner' });
  assert.equal(branched.entries.length, 4);
  assert.equal(branched.entries[3].page, 'inquiries');
});

test('portal history updates current entry in place, clamps popstate jumps, and sanitizes logout', () => {
  let history = createPortalHistory();
  history = pushPortalEntry(history, { page: 'vehicles', catalogCategory: 'Sedan' });
  history = pushPortalEntry(history, { page: 'profile' });
  history = pushPortalEntry(history, { page: 'saved' });

  history = updateCurrentPortalEntry(history, { selectedId: 'vios' });
  assert.equal(history.entries[3].selectedId, 'vios');

  assert.equal(jumpPortalHistory(history, 99).index, 3);
  assert.equal(jumpPortalHistory(history, -5).index, 0);

  const loggedOut = sanitizePortalHistoryOnLogout(history);
  assert.equal(loggedOut.entries[loggedOut.index].page, 'home');
  assert.equal(
    loggedOut.entries.some((entry) => entry.page === 'profile' || entry.page === 'saved'),
    false,
  );

  // Logging out while viewing a public page strips private entries but stays on that public page.
  const publicAfterPrivate = pushPortalEntry(history, { page: 'details', selectedId: 'vios' });
  const loggedOutPublic = sanitizePortalHistoryOnLogout(publicAfterPrivate);
  assert.equal(loggedOutPublic.entries[loggedOutPublic.index].page, 'details');
  assert.equal(
    loggedOutPublic.entries.some((entry) => entry.page === 'profile' || entry.page === 'saved'),
    false,
  );
});

test('getBackTargetLabel formats vehicle, filtered catalog, and account labels', () => {
  const vehicles = [{ id: 'supra', model: 'GR Supra' }];
  assert.equal(getBackTargetLabel({ page: 'home', catalogCategory: 'All', selectedId: null }, vehicles), 'Home');
  assert.equal(
    getBackTargetLabel({ page: 'vehicles', catalogCategory: 'SUV', selectedId: null }, vehicles),
    'Vehicles (SUV)',
  );
  assert.equal(
    getBackTargetLabel({ page: 'details', catalogCategory: 'All', selectedId: 'supra' }, vehicles),
    'Toyota GR Supra',
  );
  assert.equal(
    getBackTargetLabel({ page: 'profile', catalogCategory: 'All', selectedId: null }, vehicles),
    'My account',
  );
});
