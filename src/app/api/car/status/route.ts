import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { getLiveCarTelemetry } from '@/lib/mqtt';

export async function GET() {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await getLiveCarTelemetry(1);
    return NextResponse.json(data);
  } catch (err) {
    console.error('Error in /api/car/status:', err);
    return NextResponse.json({ error: 'Failed to fetch status' }, { status: 500 });
  }
}
