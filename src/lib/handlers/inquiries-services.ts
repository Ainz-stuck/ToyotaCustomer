import {
  authenticateCustomer,
  handleCustomerCancelPatch,
  type HandlerDeps,
  type HandlerResult,
} from '@/lib/supabase/config';
import { normalizeInquiryServiceInput } from '@/lib/validators/inquiry';
import { readBoundedJson } from '@/lib/validators/test-drive';

function result(errorOrBody: string | Record<string, unknown>, status: number): HandlerResult {
  return typeof errorOrBody === 'string'
    ? { status, body: { error: errorOrBody } }
    : { status, body: errorOrBody };
}

const authOptions = {
  unconfiguredMessage: 'Inquiries and services are not configured on the server.',
  unauthMessage: 'Sign in to submit inquiries and service requests.',
  customerSelect: 'id, first_name, last_name, email, phone',
  lookupFailedMessage: 'Could not load your customer profile.',
  logLabel: 'Inquiry',
};

/** Handle authenticated POST /api/inquiries-services writes shared with Admin Dashboard. */
export async function handleInquiriesServicesPost(
  request: Request,
  deps: HandlerDeps,
): Promise<HandlerResult> {
  const auth = await authenticateCustomer(request, deps, authOptions);
  if (auth.error) return auth.error;

  let body: unknown;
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
  const email = String(customer.email || user.email || '').trim() || null;
  const phone = String(customer.phone || '').trim() || null;
  const customerName =
    [customer.first_name, customer.last_name].filter(Boolean).join(' ').trim() ||
    email ||
    'Customer';

  const { data: rpcData, error: rpcError } = await service.rpc('submit_inquiry_service', {
    p_customer_id: customer.id,
    p_customer_name: customerName,
    p_vehicle_name: normalized.vehicleName,
    p_category: normalized.category,
    p_details: normalized.details,
    p_email: email,
    p_phone: phone,
    p_service_date: normalized.serviceDate,
  });

  if (rpcError) {
    console.error('Inquiries & services RPC failed:', rpcError.code);
    return result('Could not save your inquiry or service request. Please try again.', 500);
  }

  const rpcRecord = rpcData as { allowed?: boolean; item?: Record<string, unknown> } | null;
  if (rpcRecord?.allowed !== true) {
    return result('Too many requests sent recently. Please wait a few minutes and try again.', 429);
  }

  return result({ item: rpcRecord.item }, 201);
}

export function handleInquiriesServicesPatch(
  request: Request,
  deps: HandlerDeps,
): Promise<HandlerResult> {
  return handleCustomerCancelPatch(request, deps, {
    table: 'inquiries_services',
    unconfiguredMessage: 'Inquiries and services are not configured on the server.',
    unauthMessage: 'Sign in to cancel an inquiry or service request.',
    notFoundMessage: 'Inquiry or service request not found.',
    cancelFailedMessage: 'Could not cancel your inquiry or service request. Please try again.',
    logLabel: 'Inquiry',
  });
}
