import { normalizeInquiryServiceInput } from './inquiry-validation.mjs';
import { parseBearerToken, readBoundedJson } from './test-drive-validation.mjs';

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_SUBMISSIONS = 5;

function result(errorOrBody, status) {
  return typeof errorOrBody === 'string'
    ? { status, body: { error: errorOrBody } }
    : { status, body: errorOrBody };
}

function escapeIlikeLiteral(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

async function authenticateCustomer(request, { env, createClient }) {
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return { error: result('Inquiries and services are not configured on the server.', 503) };
  }

  const authorization = parseBearerToken(request.headers.get('authorization'));
  if (authorization.invalid || !authorization.token) {
    return { error: result('Sign in to view or submit inquiries and service requests.', 401) };
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(authorization.token);
  if (userError || !userData?.user) {
    return { error: result('Your session is invalid. Sign in again.', 401) };
  }

  const service = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: customer, error: customerError } = await service
    .from('customers')
    .select('id, first_name, last_name, email, phone')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (customerError) {
    console.error('Inquiry customer lookup failed:', customerError.code);
    return { error: result('Could not load your customer profile.', 500) };
  }
  if (!customer) {
    return { error: result('Your customer profile is not linked yet.', 409) };
  }

  return { service, user: userData.user, customer };
}

/** Handle authenticated GET /api/inquiries-services reads for the customer queue. */
export async function handleInquiriesServicesGet(request, deps) {
  const auth = await authenticateCustomer(request, deps);
  if (auth.error) return auth.error;

  const { service, user, customer } = auth;
  const selectColumns = 'id, vehicle_name, category, details, service_date, status, created_at';
  let { data, error } = await service
    .from('inquiries_services')
    .select(selectColumns)
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false });

  if (error?.code === '42703') {
    const verifiedEmail = user.email_confirmed_at ? (customer.email || user.email || '').trim() : '';
    if (!verifiedEmail) return result({ items: [] }, 200);
    ({ data, error } = await service
      .from('inquiries_services')
      .select(selectColumns)
      .ilike('email', escapeIlikeLiteral(verifiedEmail))
      .order('created_at', { ascending: false }));
  }

  if (error) {
    console.error('Inquiries & services read failed:', error.code);
    return result('Could not load your inquiries and service requests.', 500);
  }
  return result({ items: data ?? [] }, 200);
}

/** Handle authenticated POST /api/inquiries-services writes shared with Admin Dashboard. */
export async function handleInquiriesServicesPost(request, deps) {
  const auth = await authenticateCustomer(request, deps);
  if (auth.error) return auth.error;

  let body;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RangeError) return result('Request body is too large.', 413);
    return result('Invalid request body.', 400);
  }

  let normalized;
  try {
    normalized = normalizeInquiryServiceInput(body ?? {});
  } catch (error) {
    return result(error instanceof Error ? error.message : 'Check the request details and try again.', 400);
  }

  const { service, user, customer } = auth;
  const email = (customer.email || user.email || '').trim() || null;
  const phone = (customer.phone || '').trim() || null;
  const customerName =
    [customer.first_name, customer.last_name].filter(Boolean).join(' ').trim() ||
    email ||
    'Customer';

  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  let { count: recentCount, error: countError } = await service
    .from('inquiries_services')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', customer.id)
    .gte('created_at', windowStart);

  if (countError?.code === '42703') {
    const query = service
      .from('inquiries_services')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', windowStart);
    ({ count: recentCount, error: countError } = email
      ? await query.ilike('email', escapeIlikeLiteral(email))
      : await query.eq('customer_name', customerName));
  }

  if (countError) {
    console.error('Inquiries & services rate-limit check failed:', countError.code);
    return result('Inquiries and services are temporarily unavailable.', 503);
  }
  if ((recentCount ?? 0) >= RATE_LIMIT_MAX_SUBMISSIONS) {
    return result('Too many requests sent recently. Please wait a few minutes and try again.', 429);
  }

  const baseRow = {
    customer_name: customerName,
    vehicle_name: normalized.vehicleName,
    category: normalized.category,
    details: normalized.details,
    email,
    phone,
    service_date: normalized.serviceDate,
    status: 'New',
  };

  let { error: insertError } = await service.from('inquiries_services').insert({
    customer_id: customer.id,
    ...baseRow,
  });

  if (insertError?.code === '42703') {
    ({ error: insertError } = await service.from('inquiries_services').insert(baseRow));
  }

  if (insertError) {
    console.error('Inquiries & services insert failed:', insertError.code);
    return result('Could not save your inquiry or service request. Please try again.', 500);
  }

  return result({ success: true }, 201);
}
