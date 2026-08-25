import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, getPortalLocked } from '@/lib/auth';
import { getDriveRoute } from '@/lib/db';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'master' && getPortalLocked()) {
    return NextResponse.json({ error: 'Site is locked, ask to unlock', locked: true }, { status: 423 });
  }

  const { id } = await context.params;
  const driveId = parseInt(id, 10);
  if (isNaN(driveId)) {
    return NextResponse.json({ error: 'Invalid drive ID' }, { status: 400 });
  }

  try {
    const points = await getDriveRoute(driveId);
    return NextResponse.json({ driveId, points });
  } catch (err) {
    console.error('Error fetching drive route:', err);
    return NextResponse.json({ error: 'Failed to fetch route' }, { status: 500 });
  }
}
