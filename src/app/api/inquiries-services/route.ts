import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { handleInquiriesServicesPost } from '../../../lib/inquiries-services-handler.mjs';

export async function POST(request: Request) {
  const result = await handleInquiriesServicesPost(request, {
    env: process.env,
    createClient,
  });
  return NextResponse.json(result.body, { status: result.status });
}
