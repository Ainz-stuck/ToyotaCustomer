import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { handleTestDrivePatch, handleTestDrivePost } from '@/lib/handlers/test-drive';
import { TEST_DRIVE_SLOTS } from '@/lib/supabase/config';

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
