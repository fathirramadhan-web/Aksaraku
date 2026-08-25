import { NextRequest, NextResponse } from 'next/server';
import { getPublishedPoems, createPoem } from '@/lib/store';
import { isAdmin } from '@/lib/auth';
import { sanitizePoemHtml } from '@/lib/sanitize';

export const runtime = 'nodejs';

export async function GET() {
  const poems = await getPublishedPoems();
  return NextResponse.json(poems);
}

function parseTags(tags: unknown): string[] {
  if (Array.isArray(tags)) return tags.map(String).map((s) => s.trim()).filter(Boolean);
  return String(tags || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const raw = await req.json();
  const title = (raw.title || '').toString().trim().slice(0, 200);
  const clean = typeof raw.body === 'string' ? sanitizePoemHtml(raw.body) : '';
  if (!title || !clean) {
    return NextResponse.json({ error: 'Judul dan isi wajib diisi' }, { status: 400 });
  }
  const poem = await createPoem({
    title,
    body: clean,
    tags: parseTags(raw.tags),
    published: raw.published !== false,
  });
  // Beri tahu pelanggan newsletter (fire-and-forget, tidak menggagalkan publikasi).
  if (poem.published) {
    import('@/lib/newsletter')
      .then((m) => m.notifyNewPoem(poem))
      .catch(() => {});
  }
  return NextResponse.json(poem, { status: 201 });
}
