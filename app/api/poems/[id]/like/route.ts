import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/store';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/csrf';

// Endpoint like. Butuh sesi; satu pembaca hanya bisa like sekali per sajak.
export const runtime = 'nodejs';

const LOCAL_LIKES_KEY = 'aksaraku_likes';

function alreadyLikedLocal(poemId: string): boolean {
  // Mode lokal (tanpa Supabase): tandai per browser via cookie sederhana.
  return false; // diganti logika cookie di handler
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'Origin tidak valid' }, { status: 403 });
  }
  const rl = rateLimit(`like:${clientIp(req)}`, 30, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Terlalu sering' }, { status: 429 });
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Masuk dulu untuk memberi suka' }, { status: 401 });
  }
  const { id } = await params;
  const { incLike, allLikes, getLikeCount } = await import('@/lib/store');
  const { findReaderById } = await import('@/lib/store');

  if (supabaseConfigured()) {
    const reader = session.uid ? await findReaderById(session.uid) : null;
    if (!reader) {
      return NextResponse.json({ error: 'Sesi tidak valid' }, { status: 401 });
    }
    // Cek duplikat via tabel poem_likes (lihat supabase-likes.sql).
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY!,
      { auth: { persistSession: false } }
    );
    const { data: existing } = await sb
      .from('poem_likes')
      .select('poem_id')
      .eq('poem_id', id)
      .eq('reader_id', reader.id)
      .maybeSingle();
    if (existing) {
      const count = await getLikeCount(id);
      return NextResponse.json({ count, liked: true, already: true });
    }
    const { error } = await sb
      .from('poem_likes')
      .insert({ poem_id: id, reader_id: reader.id });
    if (error) {
      const count = await getLikeCount(id);
      return NextResponse.json({ count, liked: true, already: true });
    }
    const count = await incLike(id);
    return NextResponse.json({ count, liked: true });
  }

  // Mode lokal: pakai cookie agar satu browser sekali like.
  const seen = req.cookies.get(LOCAL_LIKES_KEY)?.value ?? '';
  const entries = new Set(seen ? seen.split(',') : []);
  const key = id;
  if (entries.has(key)) {
    const likes = await allLikes();
    return NextResponse.json({ count: likes[id] ?? 0, liked: true, already: true });
  }
  entries.add(key);
  const count = await incLike(id);
  const res = NextResponse.json({ count, liked: true });
  res.cookies.set(LOCAL_LIKES_KEY, Array.from(entries).join(','), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
