import crypto from 'crypto';

const CAPTCHA_HMAC_SECRET = process.env.SESSION_SECRET || 'teslamate-gps-captcha-secret-key-salt';

export interface CaptchaChallenge {
  id: string;
  svg: string;
}

function getRandomChar(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return chars.charAt(Math.floor(Math.random() * chars.length));
}

export function generateSvgCaptcha(): CaptchaChallenge {
  const length = 5;
  let text = '';
  for (let i = 0; i < length; i++) {
    text += getRandomChar();
  }

  const width = 160;
  const height = 50;

  // Generate noise lines
  let noiseLines = '';
  for (let i = 0; i < 4; i++) {
    const x1 = Math.floor(Math.random() * width);
    const y1 = Math.floor(Math.random() * height);
    const x2 = Math.floor(Math.random() * width);
    const y2 = Math.floor(Math.random() * height);
    const color = ['#00f0aa', '#00b4d8', '#ffb703', '#94a3b8'][i % 4];
    noiseLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.5" stroke-opacity="0.4" />`;
  }

  // Generate noise dots
  let noiseDots = '';
  for (let i = 0; i < 30; i++) {
    const cx = Math.floor(Math.random() * width);
    const cy = Math.floor(Math.random() * height);
    const r = Math.floor(Math.random() * 2) + 1;
    noiseDots += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#64748b" opacity="0.3" />`;
  }

  // Render individual characters with slight rotation & offset
  let charElements = '';
  for (let i = 0; i < length; i++) {
    const char = text[i];
    const x = 20 + i * 26 + Math.floor(Math.random() * 6 - 3);
    const y = 34 + Math.floor(Math.random() * 6 - 3);
    const rot = Math.floor(Math.random() * 30 - 15);
    const colors = ['#00f0aa', '#38bdf8', '#fbbf24', '#f43f5e', '#a855f7'];
    const fill = colors[i % colors.length];

    charElements += `
      <text 
        x="${x}" 
        y="${y}" 
        font-family="monospace, sans-serif" 
        font-size="28" 
        font-weight="900" 
        fill="${fill}" 
        transform="rotate(${rot} ${x} ${y})"
        letter-spacing="2"
      >${char}</text>
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background-color: #0f172a; border-radius: 12px;">
      <defs>
        <linearGradient id="bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f172a" />
          <stop offset="100%" stop-color="#1e293b" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg-grad)" rx="12" />
      ${noiseDots}
      ${noiseLines}
      ${charElements}
    </svg>
  `.trim();

  const payload = JSON.stringify({
    text: text.toLowerCase(),
    exp: Date.now() + 5 * 60 * 1000, // 5 minutes expiration
  });

  const hmac = crypto.createHmac('sha256', CAPTCHA_HMAC_SECRET).update(payload).digest('hex');
  const token = Buffer.from(`${payload}.${hmac}`).toString('base64url');

  return {
    id: token,
    svg,
  };
}

export function verifySvgCaptcha(token: string, userInput: string): boolean {
  if (!token || !userInput) return false;
  try {
    const raw = Buffer.from(token, 'base64url').toString('utf8');
    const lastDotIndex = raw.lastIndexOf('.');
    if (lastDotIndex === -1) return false;

    const payload = raw.substring(0, lastDotIndex);
    const signature = raw.substring(lastDotIndex + 1);

    const expectedSig = crypto.createHmac('sha256', CAPTCHA_HMAC_SECRET).update(payload).digest('hex');
    if (signature !== expectedSig) {
      return false;
    }

    const data = JSON.parse(payload);
    if (Date.now() > data.exp) {
      return false;
    }

    return data.text === userInput.trim().toLowerCase();
  } catch {
    return false;
  }
}

export async function verifyTurnstile(token: string, remoteIp?: string): Promise<boolean> {
  const secretKey = process.env.CF_TURNSTILE_SECRET_KEY;
  if (!secretKey) return false;

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp) formData.append('remoteip', remoteIp);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    const outcome = await res.json();
    return !!outcome.success;
  } catch (err) {
    console.error('Turnstile verification error:', err);
    return false;
  }
}

export async function verifyHCaptcha(token: string, remoteIp?: string): Promise<boolean> {
  const secretKey = process.env.HCAPTCHA_SECRET_KEY;
  if (!secretKey) return false;

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp) formData.append('remoteip', remoteIp);

    const res = await fetch('https://api.hcaptcha.com/siteverify', {
      method: 'POST',
      body: formData,
    });
    const outcome = await res.json();
    return !!outcome.success;
  } catch (err) {
    console.error('hCaptcha verification error:', err);
    return false;
  }
}
