export const INQUIRY_CATEGORIES: readonly ['Car inquiry', 'Service & repair'];
export const INQUIRY_STATUSES: readonly ['New', 'In progress', 'Waiting parts', 'Completed', 'Cancelled'];

export function normalizeInquiryServiceInput(input: {
  vehicleName?: string | null;
  category: string;
  details: string;
  serviceDate?: string | null;
}): {
  vehicleName: string;
  category: 'Car inquiry' | 'Service & repair';
  details: string;
  serviceDate: string | null;
};

export function formatInquiryDay(value: string): string;
export function mapInquiryRow(row: Record<string, unknown>): {
  id: string;
  vehicle: string;
  category: 'Car inquiry' | 'Service & repair';
  details: string;
  serviceDate: string;
  status: string;
  created: string;
};
