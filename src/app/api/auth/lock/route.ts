import { NextRequest, NextResponse } from 'next/server';
import { isMasterUser, getPortalLocked, setPortalLocked } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    portalLocked: getPortalLocked(),
  });
}

export async function POST(req: NextRequest) {
  const isMaster = await isMasterUser();
  if (!isMaster) {
    return NextResponse.json(
      { success: false, error: 'Forbidden: Master PIN required to lock or unlock the portal.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { locked } = body;
    if (typeof locked !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Invalid parameter "locked". Must be boolean.' },
        { status: 400 }
      );
    }

    setPortalLocked(locked);

    return NextResponse.json({
      success: true,
      portalLocked: getPortalLocked(),
    });
  } catch (err) {
    console.error('Error updating portal lock:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
