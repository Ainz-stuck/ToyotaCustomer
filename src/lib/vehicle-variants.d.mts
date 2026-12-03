export type VehicleVariant = {
  name: string;
  price: number | null;
  engine: string | null;
  transmission: string | null;
};

export const toyotaVariantCatalog: Record<string, VehicleVariant[]>;
