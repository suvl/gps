import { NextResponse } from 'next/server';
import { getCurrentSession, getPortalLocked } from '@/lib/auth';
import { getRecentDrives, getRecentCharges } from '@/lib/db';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'master' && getPortalLocked()) {
    return NextResponse.json({ error: 'Site is locked, ask to unlock', locked: true }, { status: 423 });
  }

  try {
    const [drives, charges] = await Promise.all([
      getRecentDrives(1, 20),
      getRecentCharges(1, 20),
    ]);

    return NextResponse.json({ drives, charges });
  } catch (err) {
    console.error('Error fetching history:', err);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}
