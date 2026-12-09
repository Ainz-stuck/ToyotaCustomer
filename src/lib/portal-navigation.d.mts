import type { PortalVehicle } from './api';
import type { CustomerPage } from '../components/PortalShared';

export type PortalNavEntry = {
  page: CustomerPage;
  selectedId: string | null;
  selectedVariant: string;
  catalogCategory: string;
  inquiryVehicle: string;
};

export type PortalHistory = {
  entries: PortalNavEntry[];
  index: number;
};

export const PROTECTED_PORTAL_PAGES: CustomerPage[];
export const DEFAULT_PORTAL_ENTRY: PortalNavEntry;

export function isSamePortalEntry(a: PortalNavEntry, b: PortalNavEntry): boolean;
export function createPortalHistory(initialEntry?: Partial<PortalNavEntry>): PortalHistory;
export function pushPortalEntry(history: PortalHistory, nextEntry: Partial<PortalNavEntry>): PortalHistory;
export function updateCurrentPortalEntry(
  history: PortalHistory,
  patch: Partial<PortalNavEntry>,
): PortalHistory;
export function stepPortalBack(history: PortalHistory): { history: PortalHistory; moved: boolean };
export function jumpPortalHistory(history: PortalHistory, targetIndex: number): PortalHistory;
export function sanitizePortalHistoryOnLogout(history: PortalHistory): PortalHistory;
export function getBackTargetLabel(entry: PortalNavEntry | null | undefined, vehicles?: PortalVehicle[]): string;
