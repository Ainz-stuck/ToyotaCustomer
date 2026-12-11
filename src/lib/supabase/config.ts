import { isUuid, parseBearerToken, readBoundedJson } from '@/lib/validators/test-drive';

// Site-wide settings. Override in .env.local, nothing here is data from the database.
export const DEALERSHIP_NAME = process.env.NEXT_PUBLIC_DEALERSHIP_NAME ?? 'Toyota Dealership';

// Test drive time slots offered on the booking form (comma-separated).
export const TEST_DRIVE_SLOTS: string[] = (
  process.env.NEXT_PUBLIC_TEST_DRIVE_SLOTS ?? '9:00 AM,10:00 AM,1:00 PM,3:00 PM'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export type HandlerResult = {
  status: number;
  body: Record<string, unknown>;
};

export type SupabaseClientFactory = (
  url: string,
  key: string,
  options?: { auth: { autoRefreshToken: boolean; persistSession: boolean } },
) => unknown;

export type HandlerDeps = {
  env: Record<string, string | undefined>;
  createClient: SupabaseClientFactory;
};

type MinimalRealtimeChannel = {
  on: (
    type: 'postgres_changes',
    filter: { event: '*'; schema: 'public'; table: string },
    callback: () => void,
  ) => MinimalRealtimeChannel;
  subscribe: () => unknown;
};

type MinimalRealtimeClient = {
  channel: (name: string) => MinimalRealtimeChannel;
  removeChannel: (channel: MinimalRealtimeChannel) => unknown;
};

type MinimalServiceQueryResult<T = Record<string, unknown>> = Promise<{
  data: T | null;
  error: { code?: string; message?: string } | null;
}>;

type MinimalServiceQueryBuilder = {
  select: (columns?: string) => MinimalServiceQueryBuilder;
  update: (values: Record<string, unknown>) => MinimalServiceQueryBuilder;
  insert: (values: Record<string, unknown>) => Promise<{ error: { code?: string; message?: string } | null }>;
  eq: (column: string, value: unknown) => MinimalServiceQueryBuilder;
  in: (column: string, values: unknown[]) => MinimalServiceQueryBuilder;
  not: (column: string, operator: string, value: string) => MinimalServiceQueryBuilder;
  maybeSingle: <T = Record<string, unknown>>() => MinimalServiceQueryResult<T>;
  then?: PromiseLike<{ data: Record<string, unknown>[] | null; error: { code?: string } | null }>['then'];
};

export type MinimalServiceClient = {
  auth: {
    getUser: (token: string) => Promise<{
      data: { user: { id: string; email?: string; email_confirmed_at?: string } | null } | null;
      error: unknown;
    }>;
  };
  from: (table: string) => MinimalServiceQueryBuilder;
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
};

export function getSupabaseConfig(
  url: string | undefined,
  key: string | undefined,
): { url: string; key: string } | null {
  if (Boolean(url) !== Boolean(key)) {
    throw new Error(
      'Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or leave both empty for demo mode.',
    );
  }
  return url && key ? { url, key } : null;
}

export function getSupabaseRestHeaders(key: string): Record<string, string> {
  return key.startsWith('sb_publishable_')
    ? { apikey: key }
    : { apikey: key, Authorization: `Bearer ${key}` };
}

export function isMissingColumnError(error: { code?: string } | null | undefined): boolean {
  return error?.code === '42703' || error?.code === 'PGRST204';
}

export function createTableDebouncer(
  onFlush: (table: string) => void,
  delayMs = 300,
): { trigger: (table: string) => void; clear: () => void } {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  return {
    trigger(table: string) {
      const prev = timers.get(table);
      if (prev) clearTimeout(prev);
      timers.set(
        table,
        setTimeout(() => {
          timers.delete(table);
          onFlush(table);
        }, delayMs),
      );
    },
    clear() {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    },
  };
}

export function subscribeSupabaseTables(
  client: MinimalRealtimeClient | null,
  tables: readonly string[],
  onTableChange: (table: string) => void,
  channelName: string,
  delayMs = 300,
): () => void {
  if (!client || tables.length === 0) return () => {};
  const debouncer = createTableDebouncer(onTableChange, delayMs);
  let channel = client.channel(channelName);
  for (const table of tables) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      () => debouncer.trigger(table),
    );
  }
  channel.subscribe();
  return () => {
    debouncer.clear();
    void client.removeChannel(channel);
  };
}

export async function authenticateCustomer(
  request: Request,
  { env, createClient }: HandlerDeps,
  {
    unconfiguredMessage = 'Service is not configured on the server.',
    unauthMessage = 'Sign in to continue.',
    customerSelect = 'id',
    lookupFailedMessage = 'Could not load your customer profile.',
    logLabel = 'Customer',
  }: {
    unconfiguredMessage?: string;
    unauthMessage?: string;
    customerSelect?: string;
    lookupFailedMessage?: string;
    logLabel?: string;
  } = {},
): Promise<
  | { error: HandlerResult }
  | {
      error?: undefined;
      service: MinimalServiceClient;
      user: { id: string; email?: string; email_confirmed_at?: string };
      customer: Record<string, unknown>;
      serviceRoleKey: string;
    }
> {
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return { error: { status: 503, body: { error: unconfiguredMessage } } };
  }

  const authorization = parseBearerToken(request.headers.get('authorization'));
  if (authorization.invalid || !authorization.token) {
    return { error: { status: 401, body: { error: unauthMessage } } };
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) as MinimalServiceClient;
  const { data: userData, error: userError } = await userClient.auth.getUser(authorization.token);
  if (userError || !userData?.user) {
    return { error: { status: 401, body: { error: 'Your session is invalid. Sign in again.' } } };
  }

  const service = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) as MinimalServiceClient;
  const { data: customer, error: customerError } = await service
    .from('customers')
    .select(customerSelect)
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (customerError) {
    console.error(`${logLabel} customer lookup failed:`, customerError.code);
    return { error: { status: 500, body: { error: lookupFailedMessage } } };
  }
  if (!customer) {
    return { error: { status: 409, body: { error: 'Your customer profile is not linked yet.' } } };
  }

  return { service, user: userData.user, customer, serviceRoleKey };
}

export async function handleCustomerCancelPatch(
  request: Request,
  deps: HandlerDeps,
  {
    table,
    unconfiguredMessage,
    unauthMessage,
    notFoundMessage,
    cancelFailedMessage,
    logLabel,
  }: {
    table: string;
    unconfiguredMessage: string;
    unauthMessage: string;
    notFoundMessage: string;
    cancelFailedMessage: string;
    logLabel: string;
  },
): Promise<HandlerResult> {
  const auth = await authenticateCustomer(request, deps, {
    unconfiguredMessage,
    unauthMessage,
    customerSelect: 'id',
    lookupFailedMessage: cancelFailedMessage,
    logLabel,
  });
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RangeError) return { status: 413, body: { error: 'Request body is too large.' } };
    return { status: 400, body: { error: 'Invalid request body.' } };
  }

  const id =
    body && typeof body === 'object' && !Array.isArray(body) && isUuid((body as Record<string, unknown>).id)
      ? String((body as Record<string, unknown>).id).trim()
      : null;
  if (!id) {
    return { status: 400, body: { error: 'Invalid request identifier.' } };
  }

  const { service, customer } = auth;
  const { data: updated, error: updateError } = await service
    .from(table)
    .update({ status: 'Cancelled' })
    .eq('id', id)
    .eq('customer_id', customer.id)
    .not('status', 'in', '(Completed,Cancelled)')
    .select('id, status')
    .maybeSingle();

  if (updateError) {
    console.error(`${logLabel} cancel failed:`, updateError.code);
    return { status: 500, body: { error: cancelFailedMessage } };
  }
  if (updated) {
    return { status: 200, body: { id: updated.id, status: updated.status } };
  }

  const { data: existing, error: lookupError } = await service
    .from(table)
    .select('id, status')
    .eq('id', id)
    .eq('customer_id', customer.id)
    .maybeSingle();

  if (lookupError) {
    console.error(`${logLabel} cancel check failed:`, lookupError.code);
    return { status: 500, body: { error: cancelFailedMessage } };
  }
  if (!existing) {
    return { status: 404, body: { error: notFoundMessage } };
  }
  return {
    status: 409,
    body: { error: 'This request can no longer be cancelled because it is already completed or cancelled.' },
  };
}
