export const PROTECTED_PORTAL_PAGES = ['test-drive', 'test-drives', 'inquiries', 'saved', 'notifications', 'profile'];

export const DEFAULT_PORTAL_ENTRY = {
  page: 'home',
  selectedId: null,
  selectedVariant: '',
  catalogCategory: 'All',
  inquiryVehicle: '',
};

export function isSamePortalEntry(a, b) {
  return (
    a.page === b.page &&
    a.selectedId === b.selectedId &&
    a.selectedVariant === b.selectedVariant &&
    a.catalogCategory === b.catalogCategory &&
    a.inquiryVehicle === b.inquiryVehicle
  );
}

export function createPortalHistory(initialEntry = DEFAULT_PORTAL_ENTRY) {
  return {
    entries: [{ ...DEFAULT_PORTAL_ENTRY, ...initialEntry }],
    index: 0,
  };
}

export function pushPortalEntry(history, nextEntry) {
  const normalized = { ...DEFAULT_PORTAL_ENTRY, ...nextEntry };
  const current = history.entries[history.index];
  if (current && isSamePortalEntry(current, normalized)) {
    return history;
  }
  const entries = [...history.entries.slice(0, history.index + 1), normalized];
  return {
    entries,
    index: entries.length - 1,
  };
}

export function updateCurrentPortalEntry(history, patch) {
  const current = history.entries[history.index];
  if (!current) return history;
  const updated = { ...current, ...patch };
  if (isSamePortalEntry(current, updated)) return history;
  const entries = history.entries.slice();
  entries[history.index] = updated;
  return {
    ...history,
    entries,
  };
}

export function stepPortalBack(history) {
  if (history.index <= 0) {
    return { history, moved: false };
  }
  return {
    history: {
      ...history,
      index: history.index - 1,
    },
    moved: true,
  };
}

export function jumpPortalHistory(history, targetIndex) {
  if (!history.entries.length) return history;
  const clamped = Math.max(0, Math.min(history.entries.length - 1, Math.trunc(targetIndex)));
  if (clamped === history.index) return history;
  return {
    ...history,
    index: clamped,
  };
}

export function sanitizePortalHistoryOnLogout(history) {
  const active = history.entries[history.index] ?? DEFAULT_PORTAL_ENTRY;
  const publicEntries = history.entries
    .slice(0, history.index + 1)
    .filter((entry) => !PROTECTED_PORTAL_PAGES.includes(entry.page));

  if (!publicEntries.length) {
    return createPortalHistory(DEFAULT_PORTAL_ENTRY);
  }
  if (PROTECTED_PORTAL_PAGES.includes(active.page)) {
    return pushPortalEntry(
      { entries: publicEntries, index: publicEntries.length - 1 },
      DEFAULT_PORTAL_ENTRY,
    );
  }
  return {
    entries: publicEntries,
    index: publicEntries.length - 1,
  };
}

const STATIC_LABELS = {
  home: 'Home',
  'test-drive': 'Test drive',
  'test-drives': 'My test drives',
  inquiries: 'Inquiries & services',
  saved: 'Saved vehicles',
  notifications: 'Notifications',
  profile: 'My account',
  help: 'Help',
};

export function getBackTargetLabel(entry, vehicles = []) {
  if (!entry) return 'Vehicles';
  if (entry.page === 'vehicles') {
    return entry.catalogCategory && entry.catalogCategory !== 'All'
      ? `Vehicles (${entry.catalogCategory})`
      : 'Vehicles';
  }
  if (entry.page === 'details') {
    const vehicle = entry.selectedId ? vehicles.find((v) => v.id === entry.selectedId) : null;
    return vehicle ? `Toyota ${vehicle.model}` : 'Vehicle details';
  }
  return STATIC_LABELS[entry.page] ?? 'Vehicles';
}
