export function formatPrice(price: number | null): string {
  if (price == null) return 'Price on request';
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);
}
