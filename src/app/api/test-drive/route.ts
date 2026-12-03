import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { TEST_DRIVE_SLOTS } from '../../../lib/config';
import {
  isValidTurnstileResponse,
  parseBearerToken,
  parseTestDriveSubmission,
  readBoundedJson,
} from '../../../lib/test-drive-validation.mjs';
import {
  createTestDriveRateLimitHashes,
  getTrustedVercelClientIp,
} from '../../../lib/test-drive-rate-limit.mjs';

type TurnstileResponse = { success?: boolean; hostname?: string };

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !turnstileSecret) {
    console.error('Test-drive endpoint is missing server configuration.');
    return errorResponse('Test-drive requests are not configured.', 503);
  }

  let body: unknown;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RangeError) return errorResponse('Request body is too large.', 413);
    return errorResponse('Invalid request body.', 400);
  }
  const submission = parseTestDriveSubmission(body);
  if (!submission || !TEST_DRIVE_SLOTS.includes(submission.time)) {
    return errorResponse('Check the test-drive details and try again.', 400);
  }
  const clientIp = getTrustedVercelClientIp(request.headers);
  if (!clientIp && process.env.NODE_ENV === 'production') {
    console.error('Test-drive endpoint did not receive a valid Vercel client IP.');
    return errorResponse('Test-drive requests are temporarily unavailable.', 503);
  }

  let challengeResponse: Response;
  try {
    challengeResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: turnstileSecret, response: submission.turnstileToken }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return errorResponse('Verification is temporarily unavailable. Please try again.', 503);
  }

  let challenge: TurnstileResponse;
  try {
    challenge = await challengeResponse.json() as TurnstileResponse;
  } catch {
    return errorResponse('Verification is temporarily unavailable. Please try again.', 503);
  }
  if (!challengeResponse.ok) return errorResponse('Verification is temporarily unavailable. Please try again.', 503);
  if (!isValidTurnstileResponse(challenge, new URL(request.url).hostname)) {
    return errorResponse('Complete the verification and try again.', 400);
  }

  const service = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  let customerId: string | null = null;
  const authorization = parseBearerToken(request.headers.get('authorization'));
  if (authorization.invalid) return errorResponse('Your session is invalid. Sign in again.', 401);
  if (authorization.token) {
    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(authorization.token);
    if (userError || !userData.user) return errorResponse('Your session is invalid. Sign in again.', 401);

    const { data: customer, error: customerError } = await service
      .from('customers')
      .select('id')
      .eq('user_id', userData.user.id)
      .maybeSingle();
    if (customerError) {
      console.error('Test-drive customer lookup failed:', customerError.code);
      return errorResponse('Could not link this request to your account.', 500);
    }
    if (!customer) return errorResponse('Your customer profile is not linked yet.', 409);
    customerId = customer.id;
  }

  const { data: vehicle, error: vehicleError } = await service
    .from('vehicles')
    .select('id, model, year, variant_details')
    .eq('id', submission.vehicleId)
    .eq('published', true)
    .in('status', ['Available', 'Reserved'])
    .maybeSingle();
  if (vehicleError) {
    console.error('Test-drive vehicle lookup failed:', vehicleError.code);
    return errorResponse('Could not confirm the selected vehicle.', 500);
  }
  if (!vehicle) return errorResponse('That vehicle is no longer available for requests.', 400);

  const { data: trims, error: trimsError } = await service
    .from('vehicles')
    .select('trim_level')
    .eq('model', vehicle.model)
    .eq('year', vehicle.year)
    .eq('published', true)
    .in('status', ['Available', 'Reserved']);
  if (trimsError) {
    console.error('Test-drive variant lookup failed:', trimsError.code);
    return errorResponse('Could not confirm the selected vehicle variant.', 500);
  }
  const jsonVariants = Array.isArray(vehicle.variant_details)
    ? vehicle.variant_details
        .map((item) => (typeof item === 'object' && item !== null && typeof (item as { name?: unknown }).name === 'string' ? (item as { name: string }).name.trim() : ''))
        .filter(Boolean)
    : [];
  const variants = new Set([
    ...(trims ?? []).map((trim) => trim.trim_level).filter((trim): trim is string => Boolean(trim)),
    ...jsonVariants,
  ]);
  if (submission.variant !== 'Not sure yet' && !variants.has(submission.variant)) {
    return errorResponse('Choose a valid variant for this vehicle.', 400);
  }

  const rateLimitHashes = createTestDriveRateLimitHashes(
    submission.email,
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
    return errorResponse('Test-drive requests are temporarily unavailable.', 503);
  }
  if (rateLimitAllowed !== true) {
    return errorResponse('Too many test-drive requests. Please try again later.', 429);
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
    return errorResponse('Could not save your test-drive request. Please try again.', 500);
  }

  return NextResponse.json({ success: true }, { status: 201 });
}
