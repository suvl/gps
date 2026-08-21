import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { getRecentDrives, getRecentCharges } from '@/lib/db';

export async function GET() {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
