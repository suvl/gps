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

export type UserRole = 'master' | 'normal';

export interface SessionPayload {
  role: UserRole;
  pinMasked: string;
}

// In-memory portal lock state (defaults to true / locked on startup)
let portalLocked = true;
const portalLockListeners = new Set<(locked: boolean) => void>();

export function getPortalLocked(): boolean {
  return portalLocked;
}

export function setPortalLocked(locked: boolean): void {
  portalLocked = locked;
  for (const listener of portalLockListeners) {
    try {
      listener(locked);
    } catch (e) {
      console.error('Error notifying lock listener:', e);
    }
  }
}

export function subscribeToPortalLock(listener: (locked: boolean) => void): () => void {
  portalLockListeners.add(listener);
  return () => {
    portalLockListeners.delete(listener);
  };
}

export function getMasterPins(): string[] {
  const raw = process.env.MASTER_PINS || '125727';
  return raw
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length >= 4 && /^\d+$/.test(p));
}

export function getNormalPins(): string[] {
  const raw = process.env.APP_PINS || '123456';
  return raw
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length >= 4 && /^\d+$/.test(p));
}

export function getPinRole(pin: string): UserRole | null {
  if (!pin || pin.length < 4) return null;
  const masterPins = getMasterPins();
  if (masterPins.includes(pin)) return 'master';
  const normalPins = getNormalPins();
  if (normalPins.includes(pin)) return 'normal';
  return null;
}

export function isValidPin(pin: string): boolean {
  return getPinRole(pin) !== null;
}

export async function createSessionToken(pin: string, role: UserRole): Promise<string> {
  const maskLength = Math.max(2, pin.length - 2);
  return await new SignJWT({ 
    role,
    pinMasked: `${pin.slice(0, 2)}${'*'.repeat(maskLength)}` 
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(SESSION_SECRET);
}

export async function verifySessionToken(token: string): Promise<boolean> {
  const session = await getSessionPayload(token);
  return session !== null;
}

export async function getSessionPayload(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET);
    if (!payload) return null;
    const role: UserRole = payload.role === 'master' ? 'master' : 'normal';
    return {
      role,
      pinMasked: (payload.pinMasked as string) || '****',
    };
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  return await getSessionPayload(token);
}

export async function isAuthenticated(): Promise<boolean> {
  const session = await getCurrentSession();
  return session !== null;
}

export async function isMasterUser(): Promise<boolean> {
  const session = await getCurrentSession();
  return session?.role === 'master';
}

export { AUTH_COOKIE_NAME };
