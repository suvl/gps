import { NextRequest, NextResponse } from 'next/server';
import { 
  getClientIp, 
  getFailedAttempts, 
  recordFailedAttempt, 
  resetFailedAttempts, 
  isValidPin, 
  createSessionToken, 
  AUTH_COOKIE_NAME 
} from '@/lib/auth';
import { verifySvgCaptcha, verifyTurnstile, verifyHCaptcha } from '@/lib/captcha';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const failedAttempts = getFailedAttempts(ip);
  const requiresCaptcha = failedAttempts >= 3;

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
            requiresCaptcha: true
          },
          { status: 400 }
        );
      }
    }

    // Validate 6-digit PIN
    if (!pin || typeof pin !== 'string' || !isValidPin(pin)) {
      const newFailed = recordFailedAttempt(ip);
      return NextResponse.json(
        { 
          success: false, 
          error: 'Incorrect PIN code.',
          failedAttempts: newFailed,
          requiresCaptcha: newFailed >= 3
        },
        { status: 401 }
      );
    }

    // Success: Reset failed count & generate JWT session
    resetFailedAttempts(ip);
    const token = await createSessionToken(pin);

    const res = NextResponse.json({ success: true });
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
