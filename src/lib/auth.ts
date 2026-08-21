import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'car_track_session';
const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'teslamate-gps-secret-encryption-key-for-session-jwt-32chars!'
);

// Map to store failed attempts per IP: { count: number, lastAttempt: number }
const failedAttemptsMap = new Map<string, { count: number; lastAttempt: number }>();

// Cleanup stale attempts every 15 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of failedAttemptsMap.entries()) {
    if (now - record.lastAttempt > 30 * 60 * 1000) {
      failedAttemptsMap.delete(ip);
    }
  }
}, 15 * 60 * 1000);

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return '127.0.0.1';
}

export function getFailedAttempts(ip: string): number {
  const record = failedAttemptsMap.get(ip);
  if (!record) return 0;
  if (Date.now() - record.lastAttempt > 15 * 60 * 1000) {
    failedAttemptsMap.delete(ip);
    return 0;
  }
  return record.count;
}

export function recordFailedAttempt(ip: string): number {
  const current = getFailedAttempts(ip);
  const next = current + 1;
  failedAttemptsMap.set(ip, {
    count: next,
    lastAttempt: Date.now(),
  });
  return next;
}

export function resetFailedAttempts(ip: string): void {
  failedAttemptsMap.delete(ip);
}

// Accepts any PIN of length >= 4 (supports 4, 5, 6, 8+ digits)
export function getConfiguredPins(): string[] {
  const raw = process.env.APP_PINS || '123456';
  return raw
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length >= 4 && /^\d+$/.test(p));
}

export function isValidPin(pin: string): boolean {
  if (!pin || pin.length < 4) return false;
  const pins = getConfiguredPins();
  return pins.includes(pin);
}

export async function createSessionToken(pin: string): Promise<string> {
  const maskLength = Math.max(2, pin.length - 2);
  return await new SignJWT({ pinMasked: `${pin.slice(0, 2)}${'*'.repeat(maskLength)}` })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(SESSION_SECRET);
}

export async function verifySessionToken(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET);
    return !!payload;
  } catch {
    return false;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return false;
  return await verifySessionToken(token);
}

export { AUTH_COOKIE_NAME };
