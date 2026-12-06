import { normalizeInquiryServiceInput } from './inquiry-validation.mjs';
import { authenticateCustomer, isMissingColumnError } from './supabase-config.mjs';
import { readBoundedJson } from './test-drive-validation.mjs';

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

const authOptions = {
  unconfiguredMessage: 'Inquiries and services are not configured on the server.',
  unauthMessage: 'Sign in to view or submit inquiries and service requests.',
  customerSelect: 'id, first_name, last_name, email, phone',
  lookupFailedMessage: 'Could not load your customer profile.',
  logLabel: 'Inquiry',
};

/** Handle authenticated GET /api/inquiries-services reads for the customer queue. */
export async function handleInquiriesServicesGet(request, deps) {
  const auth = await authenticateCustomer(request, deps, authOptions);
  if (auth.error) return auth.error;

  const { service, user, customer } = auth;
  const selectColumns = 'id, vehicle_name, category, details, service_date, status, created_at';
  let { data, error } = await service
    .from('inquiries_services')
    .select(selectColumns)
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false });

  if (isMissingColumnError(error)) {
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
  const auth = await authenticateCustomer(request, deps, authOptions);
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

  const { data: allowed, error: rpcError } = await service.rpc('submit_inquiry_service', {
    p_customer_id: customer.id,
    p_customer_name: customerName,
    p_vehicle_name: normalized.vehicleName,
    p_category: normalized.category,
    p_details: normalized.details,
    p_email: email,
    p_phone: phone,
    p_service_date: normalized.serviceDate,
  });

  if (!rpcError) {
    if (allowed !== true) {
      return result('Too many requests sent recently. Please wait a few minutes and try again.', 429);
    }
    return result({ success: true }, 201);
  }

  if (rpcError.code !== '42883' && rpcError.code !== 'PGRST202') {
    console.error('Inquiries & services RPC failed:', rpcError.code);
    return result('Could not save your inquiry or service request. Please try again.', 500);
  }

  // Fallback for live DBs that have not executed supabase/inquiries-services.sql yet.
  // Use GET (?select=id&limit=1) instead of HEAD so PostgREST keeps error codes like 42703 in the JSON body.
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  let { count: recentCount, error: countError } = await service
    .from('inquiries_services')
    .select('id', { count: 'exact' })
    .eq('customer_id', customer.id)
    .gte('created_at', windowStart)
    .limit(1);

  if (isMissingColumnError(countError)) {
    const verifiedEmail = user.email_confirmed_at ? (email ?? '') : '';
    if (!verifiedEmail) {
      return result('Verify your email before submitting inquiries and service requests.', 403);
    }
    ({ count: recentCount, error: countError } = await service
      .from('inquiries_services')
      .select('id', { count: 'exact' })
      .gte('created_at', windowStart)
      .ilike('email', escapeIlikeLiteral(verifiedEmail))
      .limit(1));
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

  if (isMissingColumnError(insertError)) {
    ({ error: insertError } = await service.from('inquiries_services').insert(baseRow));
  }

  if (insertError) {
    console.error('Inquiries & services insert failed:', insertError.code);
    return result('Could not save your inquiry or service request. Please try again.', 500);
  }

  return result({ success: true }, 201);
}
