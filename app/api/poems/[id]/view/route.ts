import { NextRequest, NextResponse } from 'next/server';
import { incView } from '@/lib/store';

export const runtime = 'nodejs';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const count = await incView(id);
  return NextResponse.json({ count });
}
