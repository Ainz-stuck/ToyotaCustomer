import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig, subscribeSupabaseTables } from '@/lib/supabase/config';
import {
  formatInquiryDay as day,
  mapInquiryRow,
  normalizeInquiryServiceInput,
  type Inquiry,
  type InquiryCategory,
  type InquiryInput,
  type InquiryStatus,
} from '@/lib/validators/inquiry';
import {
  isValidRegistrationPassword,
  isValidRegistrationPhone,
  REGISTRATION_PASSWORD_ERROR,
  REGISTRATION_PHONE_ERROR,
  validateRegistrationInput,
} from '@/lib/validators/registration';
import { canCustomerCancelStatus } from '@/lib/validators/test-drive';
import { mapPublicVehicleRow, type PortalVehicle, type PublicVehicleRow } from '@/lib/vehicles/mapper';
import type { VehicleVariant } from '@/lib/vehicles/variants';

export type { Inquiry, InquiryCategory, InquiryInput, InquiryStatus, PortalVehicle, VehicleVariant };

// ---- Types the UI uses ----
export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  province: string;
};
export type Notice = { id: string; title: string; body: string; read: boolean; date: string };
export type TestDrive = { id: string; vehicle: string; variant: string; date: string; time: string; status: string };
export type TestDriveInput = {
  vehicle: PortalVehicle;
  variant: string;
  date: string;
  time: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

// ---- Supabase client: only created when both keys are filled in .env.local ----
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseConfig = getSupabaseConfig(url, key);
const sb: SupabaseClient | null = supabaseConfig ? createClient(supabaseConfig.url, supabaseConfig.key) : null;
export const live = sb !== null; // true = real backend, false = placeholder data

const mem = {
  get<T>(k: string, d: T): T {
    try {
      return JSON.parse(localStorage.getItem('mock:' + k) || '') as T;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    localStorage.setItem('mock:' + k, JSON.stringify(v));
  },
};
const fail = (e: { message: string } | null) => {
  if (e) throw new Error(e.message);
};

async function currentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await sb!.auth.getUser();
  fail(error);
  if (!user) throw new Error('You must be signed in.');
  return user.id;
}

let customerIdLookup: { userId: string; promise: Promise<string | null> } | null = null;

async function myCustomerIdOrNull(): Promise<string | null> {
  const {
    data: { session },
    error: sessionError,
  } = await sb!.auth.getSession();
  fail(sessionError);
  const userId = session?.user?.id ?? (await currentUserId());
  if (!customerIdLookup || customerIdLookup.userId !== userId) {
    const promise = (async () => {
      const { data, error } = await sb!
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      fail(error);
      if (!data?.id) {
        if (customerIdLookup?.userId === userId) customerIdLookup = null;
        return null;
      }
      return data.id as string;
    })().catch((err) => {
      if (customerIdLookup?.userId === userId) customerIdLookup = null;
      throw err;
    });
    customerIdLookup = { userId, promise };
  }
  return customerIdLookup.promise;
}

async function myCustomerId(): Promise<string> {
  const id = await myCustomerIdOrNull();
  if (!id) throw new Error('Customer profile not found.');
  return id;
}

async function cancelCustomerRecord(
  storageKey: 'testdrives' | 'inquiries_services',
  endpoint: string,
  id: string,
  errorLabel: string,
) {
  if (!sb) {
    const items = mem.get<Array<{ id: string; status: string }>>(storageKey, []);
    const target = items.find((item) => item.id === id);
    if (!target) throw new Error(`Could not find this ${errorLabel}.`);
    if (!canCustomerCancelStatus(target.status)) {
      throw new Error('This request can no longer be cancelled because it is already completed or cancelled.');
    }
    mem.set(
      storageKey,
      items.map((item) => (item.id === id ? { ...item, status: 'Cancelled' } : item)),
    );
    return;
  }
  const { data: session, error: sessionError } = await sb.auth.getSession();
  fail(sessionError);
  if (!session.session?.access_token) throw new Error('You must be signed in.');
  const response = await fetch(endpoint, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.session.access_token}`,
    },
    body: JSON.stringify({ id }),
  });
  let payload: { error?: string };
  try {
    payload = (await response.json()) as { error?: string };
  } catch {
    throw new Error(`The ${errorLabel} service returned an invalid response.`);
  }
  if (!response.ok) throw new Error(payload.error ?? `Could not cancel this ${errorLabel}.`);
}

export const api = {
  live,

  // ----- auth -----
  async getSession(): Promise<{ email: string } | null> {
    if (sb) {
      const { data } = await sb.auth.getSession();
      return data.session?.user.email ? { email: data.session.user.email } : null;
    }
    return mem.get<{ email: string } | null>('session', null);
  },
  onAuthChange(cb: (event: string, email: string | null) => void): () => void {
    if (!sb) return () => {};
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      if (!s?.user?.id || customerIdLookup?.userId !== s.user.id) customerIdLookup = null;
      cb(event, s?.user.email ?? null);
    });
    return () => data.subscription.unsubscribe();
  },
  async signIn(email: string, password: string) {
    if (sb) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      fail(error);
      return;
    }
    mem.set('session', { email });
  },
  async signUp(v: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    customerType: string;
  }) {
    const check = validateRegistrationInput({
      firstName: v.firstName,
      lastName: v.lastName,
      phone: v.phone,
      password: v.password,
      confirmation: v.password,
    });
    if (!check.ok) throw new Error(check.error);
    if (sb) {
      const { error } = await sb.auth.signUp({
        email: v.email,
        password: v.password,
        options: {
          emailRedirectTo: location.origin,
          data: {
            first_name: check.firstName,
            last_name: check.lastName,
            phone: check.phone,
            customer_type: v.customerType,
          },
        },
      });
      fail(error);
      return;
    }
    mem.set('profile', {
      firstName: check.firstName,
      lastName: check.lastName,
      email: v.email,
      phone: check.phone,
      street: '',
      city: '',
      province: '',
    });
  },
  async signOut() {
    customerIdLookup = null;
    if (sb) fail((await sb.auth.signOut({ scope: 'local' })).error);
    else localStorage.removeItem('mock:session');
  },
  async requestPasswordReset(email: string): Promise<boolean> {
    if (!sb) return false;
    fail((await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin })).error);
    return true;
  },
  async updatePassword(password: string) {
    if (!isValidRegistrationPassword(password)) throw new Error(REGISTRATION_PASSWORD_ERROR);
    if (sb) {
      fail((await sb.auth.updateUser({ password })).error);
      customerIdLookup = null;
      await sb.auth.signOut({ scope: 'local' });
    }
  },

  // ----- vehicles (public) -----
  async listVehicles(): Promise<PortalVehicle[]> {
    if (!sb) {
      const { getMockVehicles } = await import('@/lib/vehicles/demo-vehicles');
      return getMockVehicles();
    }
    const { data, error } = await sb.from('public_vehicles').select('*').order('model');
    fail(error);
    return ((data ?? []) as PublicVehicleRow[]).map(mapPublicVehicleRow);
  },

  // ----- test drives -----
  async submitTestDrive(t: TestDriveInput) {
    if (!sb) {
      const drives = mem.get<TestDrive[]>('testdrives', []);
      mem.set('testdrives', [
        {
          id: String(Date.now()),
          vehicle: t.vehicle.model,
          variant: t.variant,
          date: t.date,
          time: t.time,
          status: 'Scheduled',
        },
        ...drives,
      ]);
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
    try {
      result = (await response.json()) as { error?: string };
    } catch {
      throw new Error('The test-drive service returned an invalid response.');
    }
    if (!response.ok) throw new Error(result.error ?? 'Could not save your test-drive request.');
  },
  async listTestDrives(): Promise<TestDrive[]> {
    if (!sb) return mem.get<TestDrive[]>('testdrives', []).slice(0, 50);
    const customerId = await myCustomerIdOrNull();
    if (!customerId) return [];
    const { data, error } = await sb
      .from('test_drives')
      .select('id, vehicle_name, variant, preferred_date, preferred_time, status')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50);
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
  cancelTestDrive(id: string) {
    return cancelCustomerRecord('testdrives', '/api/test-drive', id, 'test-drive request');
  },

  // ----- saved vehicles -----
  async listSaved(): Promise<string[]> {
    if (!sb) return mem.get<string[]>('saved', []);
    const { data, error } = await sb.from('saved_vehicles').select('vehicle_id');
    fail(error);
    return (data ?? []).map((r) => r.vehicle_id);
  },
  async setSaved(vehicleId: string, saved: boolean) {
    if (!sb) {
      const s = mem.get<string[]>('saved', []).filter((i) => i !== vehicleId);
      mem.set('saved', saved ? [...s, vehicleId] : s);
      return;
    }
    const customer_id = await myCustomerId();
    fail(
      saved
        ? (
            await sb
              .from('saved_vehicles')
              .upsert({ customer_id, vehicle_id: vehicleId }, { onConflict: 'customer_id,vehicle_id', ignoreDuplicates: true })
          ).error
        : (await sb.from('saved_vehicles').delete().eq('customer_id', customer_id).eq('vehicle_id', vehicleId)).error,
    );
  },

  // ----- profile -----
  async getProfile(): Promise<Profile> {
    const empty: Profile = { firstName: '', lastName: '', email: '', phone: '', street: '', city: '', province: '' };
    if (!sb) return mem.get<Profile>('profile', empty);
    const { data, error } = await sb
      .from('customers')
      .select('first_name, last_name, email, phone, street, city, province')
      .eq('user_id', await currentUserId())
      .maybeSingle();
    fail(error);
    return data
      ? {
          firstName: data.first_name,
          lastName: data.last_name ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          street: data.street ?? '',
          city: data.city ?? '',
          province: data.province ?? '',
        }
      : empty;
  },
  async saveProfile(p: Profile) {
    const firstName = p.firstName.trim();
    if (!firstName) throw new Error('First name is required.');
    const phone = p.phone.trim();
    if (phone && !isValidRegistrationPhone(phone)) {
      throw new Error(REGISTRATION_PHONE_ERROR);
    }
    const normalized = { ...p, firstName, lastName: p.lastName.trim(), phone };
    if (!sb) {
      mem.set('profile', normalized);
      return;
    }
    const { data, error } = await sb
      .from('customers')
      .update({
        first_name: normalized.firstName,
        last_name: normalized.lastName,
        phone: normalized.phone,
        street: normalized.street,
        city: normalized.city,
        province: normalized.province,
      })
      .eq('user_id', await currentUserId())
      .select('id')
      .maybeSingle();
    fail(error);
    if (!data) throw new Error('Customer profile not found.');
  },

  // ----- notifications -----
  async listNotifications(): Promise<Notice[]> {
    if (!sb) return mem.get<Notice[]>('notices', []).slice(0, 50);
    const customerId = await myCustomerIdOrNull();
    if (!customerId) return [];
    const { data, error } = await sb
      .from('notifications')
      .select('id, title, body, read, created_at')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50);
    fail(error);
    return (data ?? []).map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body ?? '',
      read: n.read,
      date: day(n.created_at),
    }));
  },

  // ----- inquiries & services -----
  async listInquiries(): Promise<Inquiry[]> {
    if (!sb) return mem.get<Inquiry[]>('inquiries_services', []).slice(0, 50);
    const customerId = await myCustomerIdOrNull();
    if (!customerId) return [];
    const { data, error } = await sb
      .from('inquiries_services')
      .select('id, vehicle_name, category, details, service_date, status, created_at')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50);
    fail(error);
    return (data ?? []).map((row) => mapInquiryRow(row as Record<string, unknown>));
  },
  async createInquiry(input: InquiryInput): Promise<Inquiry> {
    const normalized = normalizeInquiryServiceInput(input);
    if (!sb) {
      const now = Date.now();
      const created: Inquiry = {
        id: String(now),
        vehicle: normalized.vehicleName,
        category: normalized.category,
        details: normalized.details,
        serviceDate: normalized.serviceDate ? day(normalized.serviceDate) : '',
        status: 'New',
        created: day(new Date(now).toISOString()),
      };
      const inquiries = mem.get<Inquiry[]>('inquiries_services', []);
      mem.set('inquiries_services', [created, ...inquiries].slice(0, 50));
      return created;
    }
    const { data: session, error: sessionError } = await sb.auth.getSession();
    fail(sessionError);
    if (!session.session?.access_token) throw new Error('You must be signed in.');
    const response = await fetch('/api/inquiries-services', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.session.access_token}`,
      },
      body: JSON.stringify(normalized),
    });
    let payload: { item?: Record<string, unknown>; error?: string };
    try {
      payload = (await response.json()) as { item?: Record<string, unknown>; error?: string };
    } catch {
      throw new Error('The inquiries & services endpoint returned an invalid response.');
    }
    if (!response.ok) throw new Error(payload.error ?? 'Could not save your inquiry or service request.');
    return payload.item
      ? mapInquiryRow(payload.item)
      : {
          id: String(Date.now()),
          vehicle: normalized.vehicleName,
          category: normalized.category,
          details: normalized.details,
          serviceDate: normalized.serviceDate ? day(normalized.serviceDate) : '',
          status: 'New',
          created: day(new Date().toISOString()),
        };
  },
  cancelInquiry(id: string) {
    return cancelCustomerRecord('inquiries_services', '/api/inquiries-services', id, 'inquiry or service request');
  },

  // ----- realtime -----
  subscribeTableChanges(
    tables: readonly string[],
    onTableChange: (table: string) => void,
    channelName: string,
  ): () => void {
    return subscribeSupabaseTables(
      sb as unknown as Parameters<typeof subscribeSupabaseTables>[0],
      tables,
      onTableChange,
      channelName,
    );
  },
};
