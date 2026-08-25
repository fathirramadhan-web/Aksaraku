import { NextRequest, NextResponse } from 'next/server';
import { unsubscribe } from '@/lib/newsletter';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') || '';
  if (!token) {
    return NextResponse.redirect(new URL('/?newsletter=invalid', req.nextUrl.origin));
  }
  const ok = await unsubscribe(token);
  return NextResponse.redirect(
    new URL(ok ? '/?newsletter=off' : '/?newsletter=invalid', req.nextUrl.origin)
  );
}
