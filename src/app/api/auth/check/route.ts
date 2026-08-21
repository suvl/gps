import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, getFailedAttempts, isAuthenticated } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const authed = await isAuthenticated();
  const failedAttempts = getFailedAttempts(ip);
  const requiresCaptcha = failedAttempts >= 3;

  let captchaType: 'turnstile' | 'hcaptcha' | 'svg' = 'svg';
  let captchaSiteKey = '';

  if (process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY) {
    captchaType = 'turnstile';
    captchaSiteKey = process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY;
  } else if (process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY) {
    captchaType = 'hcaptcha';
    captchaSiteKey = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
  }

  return NextResponse.json({
    authenticated: authed,
    failedAttempts,
    requiresCaptcha,
    captchaType,
    captchaSiteKey,
  });
}
