import { NextResponse } from 'next/server';
import { generateSvgCaptcha } from '@/lib/captcha';

export async function GET() {
  const challenge = generateSvgCaptcha();
  return NextResponse.json(challenge);
}
