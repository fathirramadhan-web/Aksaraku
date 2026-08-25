import { NextRequest, NextResponse } from 'next/server';
import { incView } from '@/lib/store';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = rateLimit(`view:${clientIp(req)}:${await params.then((p) => p.id)}`, 3, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: true }); // diam-diam abaikan spam view
  const { id } = await params;
  const count = await incView(id);
  return NextResponse.json({ count });
}
