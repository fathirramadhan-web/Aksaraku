import { NextRequest, NextResponse } from 'next/server';
import { deleteComment, getAllComments } from '@/lib/store';
import { isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';

// Daftar semua komentar untuk dashboard admin.
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await getAllComments());
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  const ok = await deleteComment(id);
  if (!ok) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
