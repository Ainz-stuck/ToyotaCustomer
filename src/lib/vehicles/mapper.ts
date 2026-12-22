import type { VehicleVariant } from '@/lib/vehicles/variants';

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

const TOYOTA_VEHICLE_PHOTOS: Record<string, string> = {
  alphard: 'https://content.toyota.com.ph/uploads/prices/1009/002_1009_1776852115045_000.webp',
  ativ: 'https://content.toyota.com.ph/uploads/prices/963/002_963_1761814066200_000.webp',
  avanza: 'https://content.toyota.com.ph/uploads/prices/737/002_737_1732172331342_000.webp',
  bz4x: 'https://content.toyota.com.ph/uploads/prices/981/002_981_1762496113831_000.webp',
  camry: 'https://content.toyota.com.ph/uploads/prices/1015/002_1015_1776941087004_000.webp',
  coaster: 'https://content.toyota.com.ph/uploads/prices/449/002_449_1732271751092_000.webp',
  'commuter deluxe': '/images/vehicles/commuter-deluxe.png',
  'corolla altis': 'https://content.toyota.com.ph/uploads/prices/1016/002_1016_1776942263728_000.webp',
  'corolla cross': 'https://content.toyota.com.ph/uploads/prices/784/002_784_1732184240610_000.webp',
  fortuner: 'https://content.toyota.com.ph/uploads/prices/913/002_913_1733805355275_000.webp',
  'fortuner gr-s': 'https://content.toyota.com.ph/uploads/prices/699/002_699_1733805317740_000.webp',
  'gl grandia': 'https://content.toyota.com.ph/uploads/prices/459/002_459_1732270747656_000.webp',
  'gl grandia tourer': 'https://content.toyota.com.ph/uploads/prices/454/002_454_1732271163148_000.webp',
  'gr 86': 'https://content.toyota.com.ph/uploads/prices/799/002_799_1732273457280_000.webp',
  'gr corolla': 'https://content.toyota.com.ph/uploads/prices/989/002_989_1766131915000_000.webp',
  'gr supra': 'https://content.toyota.com.ph/uploads/prices/887/002_887_1748497995109_000.webp',
  'gr yaris': 'https://content.toyota.com.ph/uploads/prices/681/002_681_1754384932754_000.webp',
  hiace: 'https://content.toyota.com.ph/uploads/prices/651/002_651_1732270109424_000.webp',
  hilux: 'https://content.toyota.com.ph/uploads/prices/1048/002_1048_1784685422571_000.webp',
  'hilux fleet': 'https://content.toyota.com.ph/uploads/prices/592/002_592_1790777483722_000.webp',
  innova: 'https://content.toyota.com.ph/uploads/prices/897/002_897_1732173600579_000.webp',
  'land cruiser': 'https://content.toyota.com.ph/uploads/prices/687/002_687_1732184873443_000.webp',
  'land cruiser fj': 'https://content.toyota.com.ph/uploads/prices/1040/002_1040_1786504281451_000.webp',
  'land cruiser prado': 'https://content.toyota.com.ph/uploads/prices/907/002_907_1732185083750_000.webp',
  'lite ace': 'https://content.toyota.com.ph/uploads/prices/791/002_791_1732271507268_000.webp',
  raize: 'https://content.toyota.com.ph/uploads/prices/713/002_713_1732181820284_000.webp',
  rav4: 'https://content.toyota.com.ph/uploads/prices/727/002_727_1773741117029_000.webp',
  rush: 'https://content.toyota.com.ph/uploads/prices/272/002_272_1732182956663_000.webp',
  'super grandia': 'https://content.toyota.com.ph/uploads/prices/92/002_92_1732270502033_000.webp',
  tamaraw: 'https://content.toyota.com.ph/uploads/prices/917/002_917_1733392635169_000.webp',
  'urban cruiser': 'https://content.toyota.com.ph/uploads/prices/999/002_999_1773737081261_000.webp',
  veloz: 'https://content.toyota.com.ph/uploads/prices/1010/002_1010_1776852377693_000.webp',
  vios: 'https://content.toyota.com.ph/uploads/prices/332/002_332_1732166676874_000.webp',
  wigo: 'https://content.toyota.com.ph/uploads/prices/855/002_855_1764822410038_000.webp',
  'yaris cross': 'https://content.toyota.com.ph/uploads/prices/959/002_959_1754043258295_000.webp',
  zenix: 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1797467431616_000.webp',
};

const LEGACY_VEHICLE_IMAGE_URLS: Record<string, string> = {
  'https://content.toyota.com.ph/uploads/prices/953/002_953_1764823152132_000.webp':
    TOYOTA_VEHICLE_PHOTOS['commuter deluxe'],
  'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp':
    TOYOTA_VEHICLE_PHOTOS.zenix,
};

function resolveVehicleImageUrl(rawUrl: string | null | undefined, model: string): string | null {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (trimmed) return LEGACY_VEHICLE_IMAGE_URLS[trimmed] ?? trimmed;
  return vehiclePhotoFor(model);
}

export function vehiclePhotoFor(model: string): string | null {
  return TOYOTA_VEHICLE_PHOTOS[String(model || '').trim().toLowerCase().replace(/^toyota\s+/, '')] ?? null;
}

function parseVariantDetails(
  raw: unknown,
  fallbackNames: string[],
  fallbackPrice: number | null,
): VehicleVariant[] {
  if (Array.isArray(raw)) {
    const parsed = raw
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && typeof (item as Record<string, unknown>).name === 'string')
      .map((item) => ({
        name: String(item.name).trim(),
        price: typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : null,
        engine: typeof item.engine === 'string' && item.engine.trim() ? item.engine.trim() : null,
        transmission: typeof item.transmission === 'string' && item.transmission.trim() ? item.transmission.trim() : null,
      }))
      .filter((item) => item.name.length > 0);
    if (parsed.length > 0) return parsed;
  }
  return fallbackNames.map((name) => ({ name, price: fallbackPrice, engine: null, transmission: null }));
}

export function findVehicleByModel<T extends { model: string }>(
  vehicles: readonly T[],
  targetModel: string,
): T | null {
  const normalized = String(targetModel || '').trim().toLowerCase();
  if (!normalized) return null;
  return vehicles.find((v) => String(v.model || '').trim().toLowerCase() === normalized) ?? null;
}

export function mapPublicVehicleRow(row: PublicVehicleRow): PortalVehicle {
  const rawPrice = row.price == null ? null : Number(row.price);
  const rawNames = Array.isArray(row.variants)
    ? row.variants.filter((name): name is string => typeof name === 'string')
    : [];
  const variantDetails = parseVariantDetails(row.variant_details, rawNames, rawPrice);
  const variantPrices = variantDetails
    .map((variant) => variant.price)
    .filter((p): p is number => p !== null);
  const catalogSource =
    row.catalog_source === 'toyota' || row.catalog_source === 'zigwheels' ? row.catalog_source : null;
  const price =
    (catalogSource || rawPrice == null) && variantPrices.length > 0
      ? Math.min(...variantPrices)
      : rawPrice;
  const variants = variantDetails.length > 0 ? variantDetails.map((variant) => variant.name) : rawNames;

  return {
    id: row.id,
    model: row.model,
    category: row.category,
    year: row.year,
    seats: String(row.seats ?? '-'),
    price,
    catalogSource,
    specSource: row.spec_source === 'toyota' || row.spec_source === 'zigwheels' ? row.spec_source : null,
    availability: row.availability,
    summary: row.summary ?? '',
    imageUrl: resolveVehicleImageUrl(row.image_url, row.model),
    variants,
    variantDetails,
  };
}
