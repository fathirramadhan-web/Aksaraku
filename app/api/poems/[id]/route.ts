import { NextRequest, NextResponse } from 'next/server';
import { getPoem, updatePoem, deletePoem } from '@/lib/store';
import { isAdmin } from '@/lib/auth';
import { sanitizePoemHtml } from '@/lib/sanitize';
import type { Poem } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const poem = await getPoem(id);
  if (!poem) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
  return NextResponse.json(poem);
}

function parseTags(tags: unknown): string[] {
  if (Array.isArray(tags)) return tags.map(String).map((s) => s.trim()).filter(Boolean);
  return String(tags || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  const raw = await req.json();
  const patch: Partial<Poem> = {};
  if (typeof raw.title === 'string' && raw.title.trim()) patch.title = raw.title.trim().slice(0, 200);
  if (typeof raw.body === 'string') {
    const clean = sanitizePoemHtml(raw.body);
    if (!clean) return NextResponse.json({ error: 'Isi kosong' }, { status: 400 });
    patch.body = clean;
  }
  if (typeof raw.tags !== 'undefined') patch.tags = parseTags(raw.tags);
  if (typeof raw.published === 'boolean') patch.published = raw.published;
  const updated = await updatePoem(id, patch);
  if (!updated) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  const ok = await deletePoem(id);
  if (!ok) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
