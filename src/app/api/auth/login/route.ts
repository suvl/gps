import { NextRequest, NextResponse } from 'next/server';
import { 
  getClientIp, 
  getFailedAttempts, 
  recordFailedAttempt, 
  resetFailedAttempts, 
  getPinRole,
  getPortalLocked,
  createSessionToken, 
  AUTH_COOKIE_NAME 
} from '@/lib/auth';
import { verifySvgCaptcha, verifyTurnstile, verifyHCaptcha } from '@/lib/captcha';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const failedAttempts = getFailedAttempts(ip);
  const requiresCaptcha = failedAttempts >= 3;

  const activeCaptchaType = process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY
    ? 'turnstile'
    : process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY
    ? 'hcaptcha'
    : 'svg';
  const activeCaptchaSiteKey =
    process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY ||
    process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ||
    '';

  try {
    const body = await req.json();
    const { pin, captchaToken, captchaId, captchaType } = body;

    // Validate CAPTCHA if 3 or more failed attempts
    if (requiresCaptcha) {
      let captchaValid = false;

      if (captchaType === 'turnstile') {
        captchaValid = await verifyTurnstile(captchaToken, ip);
      } else if (captchaType === 'hcaptcha') {
        captchaValid = await verifyHCaptcha(captchaToken, ip);
      } else {
        // Fallback SVG challenge
        captchaValid = verifySvgCaptcha(captchaId, captchaToken);
      }

      if (!captchaValid) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Invalid CAPTCHA challenge. Please try again.',
            failedAttempts,
            requiresCaptcha: true,
            captchaType: activeCaptchaType,
            captchaSiteKey: activeCaptchaSiteKey,
          },
          { status: 400 }
        );
      }
    }

    // Validate PIN & Determine Role
    const role = pin && typeof pin === 'string' ? getPinRole(pin) : null;
    if (!role) {
      const newFailed = recordFailedAttempt(ip);

      return NextResponse.json(
        { 
          success: false, 
          error: 'Incorrect PIN code.',
          failedAttempts: newFailed,
          requiresCaptcha: newFailed >= 3,
          captchaType: activeCaptchaType,
          captchaSiteKey: activeCaptchaSiteKey,
        },
        { status: 401 }
      );
    }

    // Success: Reset failed count & generate JWT session with role
    resetFailedAttempts(ip);
    const token = await createSessionToken(pin, role);
    const portalLocked = getPortalLocked();

    const res = NextResponse.json({ 
      success: true,
      role,
      portalLocked,
    });
    res.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
