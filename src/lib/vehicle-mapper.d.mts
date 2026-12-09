import type { VehicleVariant } from './vehicle-variants.mjs';

export type PortalVehicle = {
  id: string;
  model: string;
  category: string;
  year: number | null;
  seats: string;
  price: number | null;
  catalogSource: 'zigwheels' | 'toyota' | null;
  specSource: 'zigwheels' | 'toyota' | null;
  availability: 'Available' | 'For Reservation';
  summary: string;
  imageUrl: string | null;
  variants: string[];
  variantDetails: VehicleVariant[];
};

export type PublicVehicleRow = {
  id: string;
  model: string;
  category: string;
  year: number | null;
  seats: string | number | null;
  price: number | string | null;
  catalog_source: string | null;
  spec_source: string | null;
  availability: 'Available' | 'For Reservation';
  summary: string | null;
  image_url: string | null;
  variants: unknown;
  variant_details: unknown;
};

export function vehiclePhotoFor(model: string): string | null;
export function findVehicleByModel<T extends { model: string }>(vehicles: readonly T[], targetModel: string): T | null;
export function mapPublicVehicleRow(row: PublicVehicleRow): PortalVehicle;
