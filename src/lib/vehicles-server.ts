import { cacheLife } from 'next/cache';
import { getSupabaseConfig } from './supabase-config.mjs';
import {
  mapPublicVehicleRow,
  type PortalVehicle,
  type PublicVehicleRow,
} from './vehicle-mapper.mjs';

export async function getInitialVehicles(): Promise<PortalVehicle[]> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });

  const config = getSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  if (!config) {
    const { getMockVehicles } = await import('./demo-vehicles.mjs');
    return getMockVehicles();
  }

  const response = await fetch(
    `${config.url}/rest/v1/public_vehicles?select=*&order=model.asc`,
    {
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
      },
      signal: AbortSignal.timeout(4000),
    },
  );
  if (!response.ok) {
    throw new Error(`Supabase public_vehicles fetch failed: ${response.status}`);
  }
  const rows = (await response.json()) as PublicVehicleRow[];
  if (!Array.isArray(rows)) {
    throw new Error('Unexpected Supabase public_vehicles response.');
  }
  return rows.map(mapPublicVehicleRow);
}
