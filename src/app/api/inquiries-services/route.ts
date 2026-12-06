import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import {
  handleInquiriesServicesGet,
  handleInquiriesServicesPost,
} from '../../../lib/inquiries-services-handler.mjs';

export async function GET(request: Request) {
  const result = await handleInquiriesServicesGet(request, {
    env: process.env,
    createClient,
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: Request) {
  const result = await handleInquiriesServicesPost(request, {
    env: process.env,
    createClient,
  });
  return NextResponse.json(result.body, { status: result.status });
}
