import { NextRequest } from 'next/server';
import { getCurrentSession, getPortalLocked, subscribeToPortalLock } from '@/lib/auth';
import { getLiveCarTelemetry, subscribeToCarTelemetry } from '@/lib/mqtt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const isMaster = session.role === 'master';
  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  // Helper to safely write JSON data to SSE
  const sendEvent = async (payload: object) => {
    try {
      await writer.write(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
    } catch {
      // Ignored if stream closed
    }
  };

  // Send initial snapshot immediately
  (async () => {
    try {
      const isLocked = getPortalLocked();
      if (!isMaster && isLocked) {
        // Normal user while locked: Send lock notice only
        await sendEvent({ portalLocked: true, locked: true });
      } else {
        // Master or unlocked normal user: Send car telemetry with portalLocked state
        const initial = await getLiveCarTelemetry(1);
        await sendEvent({ ...initial, portalLocked: isLocked });
      }
    } catch (e) {
      console.error('Error streaming initial snapshot:', e);
    }
  })();

  // Subscribe to live MQTT updates
  const unsubscribeMqtt = subscribeToCarTelemetry((carId, data) => {
    if (carId === 1) {
      const isLocked = getPortalLocked();
      // Block telemetry for normal users when locked
      if (!isMaster && isLocked) {
        return;
      }
      sendEvent({ ...data, portalLocked: isLocked });
    }
  });

  // Subscribe to portal lock/unlock state changes in real-time
  const unsubscribeLock = subscribeToPortalLock(async (isLocked) => {
    if (!isMaster && isLocked) {
      // Normal user transitioned to locked
      await sendEvent({ portalLocked: true, locked: true });
    } else {
      // Unlocked or master: broadcast latest telemetry snapshot + lock status
      try {
        const snapshot = await getLiveCarTelemetry(1);
        await sendEvent({ ...snapshot, portalLocked: isLocked });
      } catch {
        await sendEvent({ portalLocked: isLocked });
      }
    }
  });

  // Heartbeat ping every 15 seconds to keep connection open
  const pingInterval = setInterval(() => {
    try {
      writer.write(encoder.encode(`: ping\n\n`));
    } catch {
      clearInterval(pingInterval);
    }
  }, 15000);

  req.signal.addEventListener('abort', () => {
    clearInterval(pingInterval);
    unsubscribeMqtt();
    unsubscribeLock();
    writer.close().catch(() => {});
  });

  return new Response(responseStream.readable, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
