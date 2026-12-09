import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { TEST_DRIVE_SLOTS } from '../../../lib/config';
import { handleTestDrivePatch, handleTestDrivePost } from '../../../lib/test-drive-handler.mjs';

export async function POST(request: Request) {
  const result = await handleTestDrivePost(request, {
    env: process.env,
    allowedSlots: TEST_DRIVE_SLOTS,
    createClient,
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function PATCH(request: Request) {
  const result = await handleTestDrivePatch(request, {
    env: process.env,
    createClient,
  });
  return NextResponse.json(result.body, { status: result.status });
}
