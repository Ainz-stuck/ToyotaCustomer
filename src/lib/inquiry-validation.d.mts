export const INQUIRY_CATEGORIES: readonly ['Car inquiry', 'Service & repair'];
export const INQUIRY_STATUSES: readonly ['New', 'In progress', 'Waiting parts', 'Completed'];

export function normalizeInquirySubject(value: string): string;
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
