import { vehiclePhotoFor, type PortalVehicle } from '@/lib/vehicles/mapper';

type DemoVehicleSeed = {
  id: string;
  model: string;
  category: string;
  year: number;
  seats: string;
  price: number | null;
  catalogSource: 'zigwheels' | 'toyota';
  summary: string;
};

const toyotaModels: DemoVehicleSeed[] = [
  { id: 'alphard', model: 'Alphard', category: 'MPV', year: 2026, seats: '7', price: 4671000, catalogSource: 'zigwheels', summary: '2.5L hybrid, CVT, 7 seats, 185 hp.' },
  { id: 'ativ', model: 'ATIV', category: 'Sedan', year: 2026, seats: '5', price: 916000, catalogSource: 'zigwheels', summary: '1.3L gasoline MT/CVT or 1.5L gasoline/hybrid CVT, 5 seats, 90-105 hp.' },
  { id: 'avanza', model: 'Avanza', category: 'MPV', year: 2026, seats: '7', price: 844000, catalogSource: 'zigwheels', summary: '1.3L/1.5L gasoline, MT/CVT, 7 seats, 97-105 hp.' },
  { id: 'bz4x', model: 'bZ4X', category: 'SUV', year: 2026, seats: '5', price: 2753000, catalogSource: 'zigwheels', summary: 'Battery-electric AWD, automatic, 5 seats, 342 hp.' },
  { id: 'camry', model: 'Camry', category: 'Sedan', year: 2026, seats: '5', price: 2657000, catalogSource: 'zigwheels', summary: '2.5L hybrid, CVT, 5 seats, 183 hp.' },
  { id: 'coaster', model: 'Coaster', category: 'Van', year: 2026, seats: '29', price: 4114000, catalogSource: 'zigwheels', summary: '4.0L diesel, manual, 29 seats, 133 hp.' },
  { id: 'commuter-deluxe', model: 'Commuter Deluxe', category: 'Van', year: 2026, seats: '15', price: 1877000, catalogSource: 'zigwheels', summary: '2.8L diesel, manual, 15 seats, 174 hp.' },
  { id: 'corolla-altis', model: 'Corolla Altis', category: 'Sedan', year: 2026, seats: '5', price: 1213000, catalogSource: 'zigwheels', summary: '1.8L gasoline or hybrid, CVT, 5 seats, 97-138 hp.' },
  { id: 'corolla-cross', model: 'Corolla Cross', category: 'SUV', year: 2026, seats: '5', price: 1514000, catalogSource: 'zigwheels', summary: '1.8L hybrid, CVT, 5 seats, 97 hp.' },
  { id: 'fortuner', model: 'Fortuner', category: 'SUV', year: 2026, seats: '7', price: 1775000, catalogSource: 'zigwheels', summary: '2.4L/2.8L diesel, MT/AT, 7 seats, 148-201 hp.' },
  { id: 'fortuner-gr-s', model: 'Fortuner GR-S', category: 'SUV', year: 2026, seats: '7', price: 2656000, catalogSource: 'zigwheels', summary: '2.8L diesel, automatic, 7 seats, 201 hp.' },
  { id: 'gl-grandia', model: 'GL Grandia', category: 'Van', year: 2026, seats: '12', price: 2310000, catalogSource: 'zigwheels', summary: '2.8L diesel, MT/AT, 12 seats, 174 hp.' },
  { id: 'gl-grandia-tourer', model: 'GL Grandia Tourer', category: 'Van', year: 2026, seats: '14', price: 2547000, catalogSource: 'zigwheels', summary: '2.8L diesel, automatic, 14 seats, 161 hp.' },
  { id: 'gr-86', model: 'GR 86', category: 'Other', year: 2026, seats: '4', price: 2716000, catalogSource: 'zigwheels', summary: '2.4L gasoline, MT/AT, 4 seats, 232 hp.' },
  { id: 'gr-corolla', model: 'GR Corolla', category: 'Hatchback', year: 2026, seats: '5', price: 3811000, catalogSource: 'zigwheels', summary: '1.6L turbo gasoline, MT/AT, 5 seats, 296 hp.' },
  { id: 'gr-supra', model: 'GR Supra', category: 'Other', year: 2026, seats: '2', price: 5552000, catalogSource: 'zigwheels', summary: '3.0L gasoline, MT/AT, 2 seats, 382 hp.' },
  { id: 'gr-yaris', model: 'GR Yaris', category: 'Hatchback', year: 2026, seats: '4', price: 3391000, catalogSource: 'zigwheels', summary: '1.6L turbo gasoline, MT/AT, 4 seats, 276 hp.' },
  { id: 'hiace', model: 'Hiace', category: 'Van', year: 2026, seats: '3', price: 1219000, catalogSource: 'zigwheels', summary: '2.8L/3.0L diesel, MT/AT, 3-15 seats, 134-174 hp.' },
  { id: 'hilux', model: 'Hilux', category: 'Pickup', year: 2026, seats: '3', price: 891000, catalogSource: 'zigwheels', summary: '2.4L/2.8L diesel, MT/AT, 3-5 seats, 148-221 hp.' },
  { id: 'hilux-fleet', model: 'Hilux Fleet', category: 'Pickup', year: 2026, seats: '3', price: 891000, catalogSource: 'toyota', summary: 'Base 2.4L diesel Cab & Chassis, 5-speed manual, 3 seats, 150 PS.' },
  { id: 'innova', model: 'Innova', category: 'MPV', year: 2026, seats: '8', price: 1267000, catalogSource: 'zigwheels', summary: '2.8L diesel, MT/AT, 7-8 seats, 168-172 hp.' },
  { id: 'land-cruiser', model: 'Land Cruiser', category: 'SUV', year: 2026, seats: '7', price: 5758000, catalogSource: 'zigwheels', summary: '3.3L V6 diesel, automatic, 7 seats, 302 hp.' },
  { id: 'land-cruiser-fj', model: 'Land Cruiser FJ', category: 'SUV', year: 2027, seats: '5', price: null, catalogSource: 'zigwheels', summary: 'Upcoming model; reference lists a 2.7L gasoline 4WD, 6-speed automatic, 5 seats, 160 hp. Price not announced.' },
  { id: 'land-cruiser-prado', model: 'Land Cruiser Prado', category: 'SUV', year: 2026, seats: '7', price: 4806000, catalogSource: 'zigwheels', summary: '2.4L turbo gasoline, automatic, 7 seats, 277 hp.' },
  { id: 'lite-ace', model: 'Lite Ace', category: 'Van', year: 2026, seats: '2', price: 651000, catalogSource: 'zigwheels', summary: '1.5L gasoline, manual, 2-12 seats, 97 hp.' },
  { id: 'raize', model: 'Raize', category: 'SUV', year: 2026, seats: '5', price: 757000, catalogSource: 'zigwheels', summary: '1.2L/1.0L turbo gasoline, MT/CVT, 5 seats, 87-97 hp.' },
  { id: 'rav4', model: 'RAV4', category: 'SUV', year: 2026, seats: '5', price: 2183000, catalogSource: 'zigwheels', summary: '2.5L hybrid, CVT, 5 seats, 183 hp.' },
  { id: 'rush', model: 'Rush', category: 'SUV', year: 2026, seats: '7', price: 1208000, catalogSource: 'zigwheels', summary: '1.5L gasoline, automatic, 7 seats, 102 hp.' },
  { id: 'super-grandia', model: 'Super Grandia', category: 'Van', year: 2026, seats: '10', price: 3331000, catalogSource: 'zigwheels', summary: '2.8L diesel, automatic, 10 seats, 174 hp.' },
  { id: 'tamaraw', model: 'Tamaraw', category: 'Other', year: 2026, seats: '2', price: 937000, catalogSource: 'zigwheels', summary: '2.0L gasoline or 2.4L diesel, MT/AT, 2-14 seats, 137-148 hp.' },
  { id: 'urban-cruiser', model: 'Urban Cruiser', category: 'SUV', year: 2026, seats: '5', price: 2135000, catalogSource: 'zigwheels', summary: 'Battery-electric 2WD, automatic, 5 seats, 174 hp.' },
  { id: 'veloz', model: 'Veloz', category: 'MPV', year: 2026, seats: '7', price: 1104000, catalogSource: 'zigwheels', summary: '1.5L gasoline, CVT, 7 seats, 105 hp.' },
  { id: 'vios', model: 'Vios', category: 'Sedan', year: 2026, seats: '5', price: 738000, catalogSource: 'zigwheels', summary: '1.3L gasoline, MT/CVT, 5 seats, 98 hp.' },
  { id: 'wigo', model: 'Wigo', category: 'Hatchback', year: 2026, seats: '5', price: 615000, catalogSource: 'zigwheels', summary: '1.0L gasoline, MT/CVT, 5 seats, 65 hp.' },
  { id: 'yaris-cross', model: 'Yaris Cross', category: 'SUV', year: 2026, seats: '5', price: 1210000, catalogSource: 'zigwheels', summary: '1.5L gasoline or hybrid, CVT, 5 seats, 90-105 hp.' },
  { id: 'zenix', model: 'Zenix', category: 'MPV', year: 2026, seats: '7', price: 1676000, catalogSource: 'zigwheels', summary: '2.0L gasoline or hybrid, CVT, 7 seats, 150-174 hp.' },
];

export async function getMockVehicles(): Promise<PortalVehicle[]> {
  const { toyotaVariantCatalog } = await import('@/lib/vehicles/variants');
  return toyotaModels.map((v) => {
    const variantDetails = toyotaVariantCatalog[v.id] ?? [];
    const variantPrices = variantDetails
      .map((variant) => variant.price)
      .filter((p): p is number => p !== null);
    return {
      ...v,
      price: variantPrices.length > 0 ? Math.min(...variantPrices) : v.price,
      specSource: v.catalogSource,
      availability: 'For Reservation' as const,
      imageUrl: vehiclePhotoFor(v.model),
      variants: variantDetails.map((variant) => variant.name),
      variantDetails,
    };
  });
}
