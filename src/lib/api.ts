import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { normalizeInquirySubject } from './inquiry-validation.mjs';
import { getSupabaseConfig } from './supabase-config.mjs';
import { toyotaVariantCatalog, type VehicleVariant } from './vehicle-variants.mjs';

export type { VehicleVariant };

// ---- Types the UI uses ----
export type PortalVehicle = { id: string; model: string; category: string; year: number | null; seats: string; price: number | null; catalogSource: 'zigwheels' | 'toyota' | null; specSource: 'zigwheels' | 'toyota' | null; availability: 'Available' | 'For Reservation'; summary: string; imageUrl: string | null; variants: string[]; variantDetails: VehicleVariant[] };
export type Profile = { firstName: string; lastName: string; email: string; phone: string; street: string; city: string; province: string };
export type Inquiry = { id: string; reference: string; title: string; status: 'Pending' | 'Responded' | 'Closed'; updated: string };
export type Notice = { id: string; title: string; body: string; read: boolean; date: string };
export type TestDrive = { id: string; vehicle: string; variant: string; date: string; time: string; status: string };
export type TestDriveInput = { vehicle: PortalVehicle; variant: string; date: string; time: string; firstName: string; lastName: string; email: string; phone: string };

const vehiclePhotoUrls: Record<string, string> = {
  alphard: 'https://content.toyota.com.ph/uploads/prices/1009/002_1009_1776852115045_000.webp',
  ativ: 'https://content.toyota.com.ph/uploads/prices/963/002_963_1761814066200_000.webp',
  avanza: 'https://content.toyota.com.ph/uploads/prices/737/002_737_1732172331342_000.webp',
  bz4x: 'https://content.toyota.com.ph/uploads/prices/981/002_981_1762496113831_000.webp',
  camry: 'https://content.toyota.com.ph/uploads/prices/1015/002_1015_1776941087004_000.webp',
  coaster: 'https://content.toyota.com.ph/uploads/prices/449/002_449_1732271751092_000.webp',
  'commuter deluxe': 'https://content.toyota.com.ph/uploads/prices/953/002_953_1764823152132_000.webp',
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
  zenix: 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp',
};
const vehiclePhotoFor = (model: string) =>
  vehiclePhotoUrls[model.trim().toLowerCase().replace(/^toyota\s+/, '')] ?? null;

// ---- Supabase client: only created when both keys are filled in .env.local ----
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseConfig = getSupabaseConfig(url, key);
const sb: SupabaseClient | null = supabaseConfig ? createClient(supabaseConfig.url, supabaseConfig.key) : null;
export const live = sb !== null; // true = real backend, false = placeholder data

// ---- Placeholder data (used only while live === false) ----
const toyotaModels: {
  id: string; model: string; category: string; year: number; seats: string;
  price: number | null; catalogSource: 'zigwheels' | 'toyota'; summary: string;
}[] = [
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
const mockVehicles: PortalVehicle[] = toyotaModels.map((v) => {
  const variantDetails = toyotaVariantCatalog[v.id] ?? [];
  const variantPrices = variantDetails.map((variant) => variant.price).filter((p): p is number => p !== null);
  return {
    ...v,
    price: variantPrices.length > 0 ? Math.min(...variantPrices) : v.price,
    specSource: v.catalogSource,
    availability: 'For Reservation',
    imageUrl: vehiclePhotoFor(v.model),
    variants: variantDetails.map((variant) => variant.name),
    variantDetails,
  };
});

function parseVariantDetails(raw: unknown, fallbackNames: string[], fallbackPrice: number | null): VehicleVariant[] {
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
const mem = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem('mock:' + k) || '') as T; } catch { return d; } },
  set(k: string, v: unknown) { localStorage.setItem('mock:' + k, JSON.stringify(v)); },
};
const day = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };
async function currentUserId(): Promise<string> {
  const { data: { user }, error } = await sb!.auth.getUser();
  fail(error);
  if (!user) throw new Error('You must be signed in.');
  return user.id;
}
async function myCustomerId(): Promise<string> {
  const { data, error } = await sb!.from('customers').select('id').eq('user_id', await currentUserId()).maybeSingle();
  fail(error); if (!data) throw new Error('Customer profile not found.'); return data.id;
}

export const api = {
  live,

  // ----- auth -----
  async getSession(): Promise<{ email: string } | null> {
    if (sb) { const { data } = await sb.auth.getSession(); return data.session?.user.email ? { email: data.session.user.email } : null; }
    return mem.get<{ email: string } | null>('session', null);
  },
  onAuthChange(cb: (event: string, email: string | null) => void): () => void {
    if (!sb) return () => {};
    const { data } = sb.auth.onAuthStateChange((event, s) => cb(event, s?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  },
  async signIn(email: string, password: string) {
    if (sb) { const { error } = await sb.auth.signInWithPassword({ email, password }); fail(error); return; }
    mem.set('session', { email });
  },
  async signUp(v: { email: string; password: string; firstName: string; lastName: string; phone: string; customerType: string }) {
    if (sb) {
      const { error } = await sb.auth.signUp({ email: v.email, password: v.password, options: { emailRedirectTo: location.origin, data: { first_name: v.firstName, last_name: v.lastName, phone: v.phone, customer_type: v.customerType } } });
      fail(error); return;
    }
    mem.set('profile', { firstName: v.firstName, lastName: v.lastName, email: v.email, phone: v.phone, street: '', city: '', province: '' });
  },
  async signOut() {
    if (sb) fail((await sb.auth.signOut({ scope: 'local' })).error);
    else localStorage.removeItem('mock:session');
  },
  async requestPasswordReset(email: string): Promise<boolean> {
    if (!sb) return false;
    fail((await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin })).error);
    return true;
  },
  async updatePassword(password: string) { if (sb) fail((await sb.auth.updateUser({ password })).error); },

  // ----- vehicles (public) -----
  async listVehicles(): Promise<PortalVehicle[]> {
    if (!sb) return mockVehicles;
    const { data, error } = await sb.from('public_vehicles').select('*').order('model'); fail(error);
    return (data ?? []).map((v) => {
      const rawPrice = v.price == null ? null : Number(v.price);
      const rawNames = Array.isArray(v.variants) ? v.variants.filter((name: unknown): name is string => typeof name === 'string') : [];
      const variantDetails = parseVariantDetails(v.variant_details, rawNames, rawPrice);
      const variantPrices = variantDetails.map((variant) => variant.price).filter((p): p is number => p !== null);
      const catalogSource = v.catalog_source === 'toyota' || v.catalog_source === 'zigwheels' ? v.catalog_source : null;
      const price = (catalogSource || rawPrice == null) && variantPrices.length > 0 ? Math.min(...variantPrices) : rawPrice;
      const variants = variantDetails.length > 0 ? variantDetails.map((variant) => variant.name) : rawNames;
      return { id: v.id, model: v.model, category: v.category, year: v.year, seats: String(v.seats ?? '-'), price, catalogSource, specSource: v.spec_source === 'toyota' || v.spec_source === 'zigwheels' ? v.spec_source : null, availability: v.availability, summary: v.summary ?? '', imageUrl: v.image_url || vehiclePhotoFor(v.model), variants, variantDetails };
    });
  },

  // ----- test drives -----
  async submitTestDrive(t: TestDriveInput) {
    if (!sb) {
      const drives = mem.get<TestDrive[]>('testdrives', []);
      mem.set('testdrives', [{ id: String(Date.now()), vehicle: t.vehicle.model, variant: t.variant, date: t.date, time: t.time, status: 'Scheduled' }, ...drives]);
      return;
    }
    const { data: session, error: sessionError } = await sb.auth.getSession();
    fail(sessionError);
    if (!session.session?.access_token) throw new Error('Sign in to submit a test-drive request.');
    const response = await fetch('/api/test-drive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.session.access_token}`,
      },
      body: JSON.stringify({
        vehicleId: t.vehicle.id,
        variant: t.variant,
        date: t.date,
        time: t.time,
        firstName: t.firstName,
        lastName: t.lastName,
        email: t.email,
        phone: t.phone,
        consent: true,
      }),
    });
    let result: { error?: string };
    try { result = await response.json() as { error?: string }; }
    catch { throw new Error('The test-drive service returned an invalid response.'); }
    if (!response.ok) throw new Error(result.error ?? 'Could not save your test-drive request.');
  },
  async listTestDrives(): Promise<TestDrive[]> {
    if (!sb) return mem.get<TestDrive[]>('testdrives', []);
    const { data, error } = await sb.from('test_drives')
      .select('id, vehicle_name, variant, preferred_date, preferred_time, status')
      .order('created_at', { ascending: false });
    fail(error);
    return (data ?? []).map((drive) => ({
      id: drive.id,
      vehicle: drive.vehicle_name,
      variant: drive.variant ?? '',
      date: drive.preferred_date ?? '',
      time: drive.preferred_time ?? '',
      status: drive.status,
    }));
  },

  // ----- saved vehicles -----
  async listSaved(): Promise<string[]> {
    if (!sb) return mem.get<string[]>('saved', []);
    const { data, error } = await sb.from('saved_vehicles').select('vehicle_id'); fail(error);
    return (data ?? []).map((r) => r.vehicle_id);
  },
  async setSaved(vehicleId: string, saved: boolean) {
    if (!sb) { const s = mem.get<string[]>('saved', []).filter((i) => i !== vehicleId); mem.set('saved', saved ? [...s, vehicleId] : s); return; }
    const customer_id = await myCustomerId();
    fail(saved ? (await sb.from('saved_vehicles').insert({ customer_id, vehicle_id: vehicleId })).error
               : (await sb.from('saved_vehicles').delete().eq('customer_id', customer_id).eq('vehicle_id', vehicleId)).error);
  },

  // ----- profile -----
  async getProfile(): Promise<Profile> {
    const empty: Profile = { firstName: '', lastName: '', email: '', phone: '', street: '', city: '', province: '' };
    if (!sb) return mem.get<Profile>('profile', empty);
    const { data, error } = await sb.from('customers').select('*').eq('user_id', await currentUserId()).maybeSingle(); fail(error);
    return data ? { firstName: data.first_name, lastName: data.last_name ?? '', email: data.email ?? '', phone: data.phone ?? '', street: data.street ?? '', city: data.city ?? '', province: data.province ?? '' } : empty;
  },
  async saveProfile(p: Profile) {
    const firstName = p.firstName.trim();
    if (!firstName) throw new Error('First name is required.');
    const normalized = { ...p, firstName, lastName: p.lastName.trim() };
    if (!sb) { mem.set('profile', normalized); return; }
    fail((await sb.from('customers').update({ first_name: normalized.firstName, last_name: normalized.lastName, phone: normalized.phone, street: normalized.street, city: normalized.city, province: normalized.province }).eq('id', await myCustomerId())).error);
  },

  // ----- notifications -----
  async listNotifications(): Promise<Notice[]> {
    if (!sb) return mem.get<Notice[]>('notices', []);
    const { data, error } = await sb.from('notifications').select('*').order('created_at', { ascending: false }); fail(error);
    return (data ?? []).map((n) => ({ id: n.id, title: n.title, body: n.body ?? '', read: n.read, date: day(n.created_at) }));
  },

  // ----- inquiries -----
  async listInquiries(): Promise<Inquiry[]> {
    if (!sb) return mem.get<Inquiry[]>('inquiries', []);
    const { data, error } = await sb.from('inquiries').select('id, reference, subject, status, updated_at').order('updated_at', { ascending: false }); fail(error);
    return (data ?? []).map((i) => ({ id: i.id, reference: i.reference, title: i.subject ?? 'General inquiry', status: i.status, updated: day(i.updated_at) }));
  },
  async createInquiry(vehicleId: string | null, subject: string, message: string) {
    const normalizedSubject = normalizeInquirySubject(subject);
    if (!message.trim() || message.length > 4000) throw new Error('Message must be between 1 and 4000 characters.');
    if (!sb) {
      const now = Date.now();
      const inquiries = mem.get<(Inquiry & { message?: string })[]>('inquiries', []);
      mem.set('inquiries', [{ id: String(now), reference: `INQ-DEMO-${String(now).slice(-5)}`, title: normalizedSubject, message, status: 'Pending', updated: day(new Date(now).toISOString()) }, ...inquiries]);
      return;
    }
    const { error } = await sb.rpc('create_customer_inquiry', {
      p_vehicle_id: vehicleId,
      p_subject: normalizedSubject,
      p_body: message,
    });
    fail(error);
  },
};
