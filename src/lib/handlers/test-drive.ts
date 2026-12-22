import {
  authenticateCustomer,
  handleCustomerCancelPatch,
  isMissingColumnError,
  type HandlerDeps,
  type HandlerResult,
} from '@/lib/supabase/config';
import {
  createTestDriveRateLimitHashes,
  getTrustedVercelClientIp,
} from '@/lib/utils/rate-limit';
import {
  parseTestDriveSubmission,
  readBoundedJson,
} from '@/lib/validators/test-drive';

function result(errorOrBody: string | Record<string, unknown>, status: number): HandlerResult {
  return typeof errorOrBody === 'string'
    ? { status, body: { error: errorOrBody } }
    : { status, body: errorOrBody };
}

export async function handleTestDrivePost(
  request: Request,
  { env, allowedSlots, createClient }: HandlerDeps & { allowedSlots: string[] },
): Promise<HandlerResult> {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Test-drive endpoint is missing server configuration.');
    return result('Test-drive requests are not configured.', 503);
  }

  let body: unknown;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RangeError) return result('Request body is too large.', 413);
    return result('Invalid request body.', 400);
  }

  const submission = parseTestDriveSubmission(body);
  if (!submission || !allowedSlots.includes(submission.time)) {
    return result('Check the test-drive details and try again.', 400);
  }

  const clientIp = getTrustedVercelClientIp(request.headers);
  if (!clientIp && env.NODE_ENV === 'production') {
    console.error('Test-drive endpoint did not receive a valid Vercel client IP.');
    return result('Test-drive requests are temporarily unavailable.', 503);
  }

  const auth = await authenticateCustomer(
    request,
    { env, createClient },
    {
      unconfiguredMessage: 'Test-drive requests are not configured.',
      unauthMessage: 'Sign in to schedule a test drive.',
      customerSelect: 'id',
      lookupFailedMessage: 'Could not link this request to your account.',
      logLabel: 'Test-drive',
    },
  );
  if (auth.error) return auth.error;
  const { service, user, customer, serviceRoleKey } = auth;
  const customerId = customer.id;

  const fetchVehicle = (columns: string) =>
    service
      .from('vehicles')
      .select(columns)
      .eq('id', submission.vehicleId)
      .eq('published', true)
      .in('status', ['Available', 'Reserved'])
      .maybeSingle();

  let { data: vehicle, error: vehicleError } = await fetchVehicle('id, model, year, variant_details');
  if (isMissingColumnError(vehicleError)) {
    ({ data: vehicle, error: vehicleError } = await fetchVehicle('id, model, year'));
  }
  if (vehicleError) {
    console.error('Test-drive vehicle lookup failed:', vehicleError.code);
    return result('Could not confirm the selected vehicle.', 500);
  }
  if (!vehicle) return result('That vehicle is no longer available for requests.', 400);

  if (submission.variant !== 'Not sure yet') {
    const rawVariantDetails = vehicle.variant_details;
    const jsonVariants = Array.isArray(rawVariantDetails)
      ? rawVariantDetails
          .map((item) =>
            typeof item === 'object' && item !== null && typeof (item as Record<string, unknown>).name === 'string'
              ? String((item as Record<string, unknown>).name).trim()
              : '',
          )
          .filter(Boolean)
      : [];
    if (!jsonVariants.includes(submission.variant)) {
      const trimsResult = await (service
        .from('vehicles')
        .select('trim_level')
        .eq('model', vehicle.model)
        .eq('year', vehicle.year)
        .eq('published', true)
        .in('status', ['Available', 'Reserved']) as unknown as Promise<{
          data: Array<{ trim_level?: string | null }> | null;
          error: { code?: string } | null;
        }>);
      const { data: trims, error: trimsError } = trimsResult;
      if (trimsError) {
        console.error('Test-drive variant lookup failed:', trimsError.code);
        return result('Could not confirm the selected vehicle variant.', 500);
      }
      const trimSet = new Set(
        (trims ?? []).map((trim) => trim.trim_level).filter((v): v is string => Boolean(v)),
      );
      if (!trimSet.has(submission.variant)) {
        return result('Choose a valid variant for this vehicle.', 400);
      }
    }
  }

  const rateLimitHashes = createTestDriveRateLimitHashes(
    user.email || String(customerId),
    clientIp ?? '127.0.0.1',
    serviceRoleKey,
  );
  const { data: rateLimitAllowed, error: rateLimitError } = await service.rpc(
    'consume_test_drive_rate_limit',
    {
      p_email_hash: rateLimitHashes.emailHash,
      p_ip_hash: rateLimitHashes.ipHash,
    },
  );
  if (rateLimitError) {
    console.error('Test-drive rate limit check failed:', rateLimitError.code);
    return result('Test-drive requests are temporarily unavailable.', 503);
  }
  if (rateLimitAllowed !== true) {
    return result('Too many test-drive requests. Please try again later.', 429);
  }

  const { error: insertError } = await service.from('test_drives').insert({
    customer_id: customerId,
    vehicle_id: vehicle.id,
    customer_name: `${submission.firstName} ${submission.lastName}`,
    vehicle_name: vehicle.model,
    variant: submission.variant,
    preferred_date: submission.date,
    preferred_time: submission.time,
    email: submission.email,
    phone: submission.phone,
    consent: submission.consent,
  });
  if (insertError) {
    console.error('Test-drive insert failed:', insertError.code);
    return result('Could not save your test-drive request. Please try again.', 500);
  }

  return result({ success: true }, 201);
}

export function handleTestDrivePatch(request: Request, deps: HandlerDeps): Promise<HandlerResult> {
  return handleCustomerCancelPatch(request, deps, {
    table: 'test_drives',
    unconfiguredMessage: 'Test-drive requests are not configured.',
    unauthMessage: 'Sign in to cancel a test drive.',
    notFoundMessage: 'Test-drive request not found.',
    cancelFailedMessage: 'Could not cancel your test-drive request. Please try again.',
    logLabel: 'Test-drive',
  });
}
