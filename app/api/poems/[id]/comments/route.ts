import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { addComment, getComments } from '@/lib/store';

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
