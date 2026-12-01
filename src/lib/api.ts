import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// ---- Types the UI uses ----
export type PortalVehicle = { id: string; model: string; category: string; year: number; seats: string; availability: 'Available' | 'For Reservation'; summary: string; imageUrl: string | null; variants: string[] };
export type Profile = { firstName: string; lastName: string; email: string; phone: string; street: string; city: string; province: string };
export type Inquiry = { id: string; reference: string; title: string; status: 'Pending' | 'Responded' | 'Closed'; updated: string };
export type Notice = { id: string; title: string; body: string; read: boolean; date: string };
export type TestDrive = { id: string; vehicle: string; variant: string; date: string; time: string; status: string };
export type TestDriveInput = { vehicle: PortalVehicle; variant: string; date: string; time: string; firstName: string; lastName: string; email: string; phone: string };

const vehiclePhotoUrls: Record<string, string> = {
  fortuner: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Toyota_Fortuner%2C_Cape_Town_%28P1060077%29.jpg/1280px-Toyota_Fortuner%2C_Cape_Town_%28P1060077%29.jpg',
  vios: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/2022_Toyota_Vios_GR-S_20221010.jpg/1280px-2022_Toyota_Vios_GR-S_20221010.jpg',
  hilux: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/2026_Toyota_Hilux_Z.jpg/1280px-2026_Toyota_Hilux_Z.jpg',
  'corolla cross': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/2022_Toyota_Corolla_Cross_L_FWD%2C_Front_Left%2C_11-21-2021.jpg/1280px-2022_Toyota_Corolla_Cross_L_FWD%2C_Front_Left%2C_11-21-2021.jpg',
  innova: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/2024_Toyota_Innova_2.8_V_in_White_Pearl_Crystal_Shine%2C_front_left.jpg/1280px-2024_Toyota_Innova_2.8_V_in_White_Pearl_Crystal_Shine%2C_front_left.jpg',
  raize: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/2021_Toyota_Raize_1.0T_G_%28Indonesia%29_front_view.jpg/1280px-2021_Toyota_Raize_1.0T_G_%28Indonesia%29_front_view.jpg',
};
const vehiclePhotoFor = (model: string) =>
  vehiclePhotoUrls[model.trim().toLowerCase().replace(/^toyota\s+/, '')] ?? null;

// ---- Supabase client: only created when both keys are filled in .env.local ----
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const sb: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const live = sb !== null; // true = real backend, false = placeholder data

// ---- Placeholder data (used only while live === false) ----
const mockVehicles: PortalVehicle[] = ([
  { id: '1', model: 'Fortuner', category: 'SUV', year: 2026, seats: '7', availability: 'Available', summary: 'A spacious SUV designed for versatile journeys.' },
  { id: '2', model: 'Vios', category: 'Sedan', year: 2026, seats: '5', availability: 'Available', summary: 'A practical sedan for comfortable everyday driving.' },
  { id: '3', model: 'Hilux', category: 'Pickup', year: 2026, seats: '5', availability: 'Available', summary: 'Capability for demanding work and daily utility.' },
  { id: '4', model: 'Corolla Cross', category: 'SUV', year: 2026, seats: '5', availability: 'For Reservation', summary: 'Confident crossover comfort with hybrid efficiency.' },
  { id: '5', model: 'Innova', category: 'MPV', year: 2026, seats: '7', availability: 'Available', summary: 'Flexible space for families and passengers.' },
  { id: '6', model: 'Raize', category: 'SUV', year: 2026, seats: '5', availability: 'Available', summary: 'A compact SUV made for life in the city.' },
] as Omit<PortalVehicle, 'imageUrl' | 'variants'>[]).map((v) => ({ ...v, imageUrl: vehiclePhotoFor(v.model), variants: [] }));
const mem = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem('mock:' + k) || '') as T; } catch { return d; } },
  set(k: string, v: unknown) { localStorage.setItem('mock:' + k, JSON.stringify(v)); },
};
const day = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };
async function myCustomerId(): Promise<string> {
  const { data, error } = await sb!.from('customers').select('id').maybeSingle();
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
  async signOut() { if (sb) await sb.auth.signOut(); else localStorage.removeItem('mock:session'); },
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
    return (data ?? []).map((v) => ({ id: v.id, model: v.model, category: v.category, year: v.year, seats: String(v.seats ?? '-'), availability: v.availability, summary: v.summary ?? '', imageUrl: v.image_url || vehiclePhotoFor(v.model), variants: Array.isArray(v.variants) ? v.variants : [] }));
  },

  // ----- test drives -----
  async submitTestDrive(t: TestDriveInput, turnstileToken: string) {
    if (!sb) {
      const drives = mem.get<TestDrive[]>('testdrives', []);
      mem.set('testdrives', [{ id: String(Date.now()), vehicle: t.vehicle.model, variant: t.variant, date: t.date, time: t.time, status: 'Scheduled' }, ...drives]);
      return;
    }
    const { data: session, error: sessionError } = await sb.auth.getSession();
    fail(sessionError);
    const response = await fetch('/api/test-drive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session.session?.access_token ? { Authorization: `Bearer ${session.session.access_token}` } : {}),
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
        turnstileToken,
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
    const { data, error } = await sb.from('customers').select('*').maybeSingle(); fail(error);
    return data ? { firstName: data.first_name, lastName: data.last_name ?? '', email: data.email ?? '', phone: data.phone ?? '', street: data.street ?? '', city: data.city ?? '', province: data.province ?? '' } : empty;
  },
  async saveProfile(p: Profile) {
    if (!sb) { mem.set('profile', p); return; }
    fail((await sb.from('customers').update({ first_name: p.firstName, last_name: p.lastName, phone: p.phone, street: p.street, city: p.city, province: p.province }).eq('id', await myCustomerId())).error);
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
    if (!message.trim() || message.length > 4000) throw new Error('Message must be between 1 and 4000 characters.');
    if (!sb) {
      const now = Date.now();
      const inquiries = mem.get<(Inquiry & { message?: string })[]>('inquiries', []);
      mem.set('inquiries', [{ id: String(now), reference: `INQ-DEMO-${String(now).slice(-5)}`, title: subject, message, status: 'Pending', updated: day(new Date(now).toISOString()) }, ...inquiries]);
      return;
    }
    const { error } = await sb.rpc('create_customer_inquiry', {
      p_vehicle_id: vehicleId,
      p_subject: subject,
      p_body: message,
    });
    fail(error);
  },
};
