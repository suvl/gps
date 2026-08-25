import { NextResponse } from 'next/server';
import { getCurrentSession, getPortalLocked } from '@/lib/auth';
import { getLiveCarTelemetry } from '@/lib/mqtt';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'master' && getPortalLocked()) {
    return NextResponse.json({ error: 'Site is locked, ask to unlock', locked: true }, { status: 423 });
  }

  try {
    const data = await getLiveCarTelemetry(1);
    return NextResponse.json(data);
  } catch (err) {
    console.error('Error in /api/car/status:', err);
    return NextResponse.json({ error: 'Failed to fetch status' }, { status: 500 });
  }
}
