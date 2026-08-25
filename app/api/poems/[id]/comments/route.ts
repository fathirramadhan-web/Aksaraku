import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { addComment, getComments } from '@/lib/store';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return NextResponse.json(await getComments(id));
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'Origin tidak valid' }, { status: 403 });
  }
  const ip = clientIp(req);
  const rl = rateLimit(`comment:${ip}`, 5, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Terlalu sering berkomentar, coba lagi nanti' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
    );
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Masuk dulu untuk berkomentar' }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json();
  const text = (body.body || '').toString().trim();
  if (!text) {
    return NextResponse.json({ error: 'Komentar kosong' }, { status: 400 });
  }
  const c = await addComment(id, session.name || 'Pembaca', text.slice(0, 1000), session.uid);
  return NextResponse.json(c, { status: 201 });
}
