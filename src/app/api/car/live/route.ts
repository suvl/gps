import { NextRequest } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { getLiveCarTelemetry, subscribeToCarTelemetry } from '@/lib/mqtt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authed = await isAuthenticated();
  if (!authed) {
    return new Response('Unauthorized', { status: 401 });
  }

  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  // Send initial snapshot immediately
  (async () => {
    try {
      const initial = await getLiveCarTelemetry(1);
      writer.write(encoder.encode(`data: ${JSON.stringify(initial)}\n\n`));
    } catch (e) {
      console.error('Error streaming initial snapshot:', e);
    }
  })();

  // Subscribe to live MQTT updates
  const unsubscribe = subscribeToCarTelemetry((carId, data) => {
    if (carId === 1) {
      try {
        writer.write(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      } catch (err) {
        console.error('SSE write error:', err);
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
    unsubscribe();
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
