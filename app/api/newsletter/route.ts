import { NextRequest, NextResponse } from 'next/server';
import { subscribe } from '@/lib/newsletter';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'Origin tidak valid' }, { status: 403 });
  }
  const rl = rateLimit(`newsletter:${clientIp(req)}`, 3, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Terlalu sering, coba lagi nanti' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email : '';
  const sub = await subscribe(email).catch(() => null);
  if (!sub) {
    return NextResponse.json(
      { error: 'Email tidak valid atau sudah terdaftar' },
      { status: 400 }
    );
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
