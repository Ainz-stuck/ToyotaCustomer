import { isUuid, parseBearerToken, readBoundedJson } from './test-drive-validation.mjs';

export function getSupabaseConfig(url, key) {
  if (Boolean(url) !== Boolean(key)) {
    throw new Error('Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or leave both empty for demo mode.');
  }
  return url && key ? { url, key } : null;
}

export function getSupabaseRestHeaders(key) {
  return key.startsWith('sb_publishable_')
    ? { apikey: key }
    : { apikey: key, Authorization: `Bearer ${key}` };
}

export function isMissingColumnError(error) {
  return error?.code === '42703' || error?.code === 'PGRST204';
}

export function createTableDebouncer(onFlush, delayMs = 300) {
  const timers = new Map();
  return {
    trigger(table) {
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

export function subscribeSupabaseTables(client, tables, onTableChange, channelName, delayMs = 300) {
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
  request,
  { env, createClient },
  {
    unconfiguredMessage = 'Service is not configured on the server.',
    unauthMessage = 'Sign in to continue.',
    customerSelect = 'id',
    lookupFailedMessage = 'Could not load your customer profile.',
    logLabel = 'Customer',
  } = {},
) {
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
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(authorization.token);
  if (userError || !userData?.user) {
    return { error: { status: 401, body: { error: 'Your session is invalid. Sign in again.' } } };
  }

  const service = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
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
  request,
  deps,
  {
    table,
    unconfiguredMessage,
    unauthMessage,
    notFoundMessage,
    cancelFailedMessage,
    logLabel,
  },
) {
  const auth = await authenticateCustomer(request, deps, {
    unconfiguredMessage,
    unauthMessage,
    customerSelect: 'id',
    lookupFailedMessage: cancelFailedMessage,
    logLabel,
  });
  if (auth.error) return auth.error;

  let body;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RangeError) return { status: 413, body: { error: 'Request body is too large.' } };
    return { status: 400, body: { error: 'Invalid request body.' } };
  }

  const id = body && typeof body === 'object' && !Array.isArray(body) && isUuid(body.id) ? body.id.trim() : null;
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
