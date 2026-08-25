import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/store';

export const runtime = 'nodejs';

// Upload gambar ke Supabase Storage (bucket publik).
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseConfigured()) {
    return NextResponse.json(
      { error: 'Storage belum aktif: isi SUPABASE_URL dan SERVICE_ROLE_KEY' },
      { status: 501 }
    );
  }

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'Maksimal 5MB' }, { status: 400 });
  }
  const type = file.type || 'image/png';
  if (!type.startsWith('image/')) {
    return NextResponse.json({ error: 'Harus berupa gambar' }, { status: 400 });
  }

  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  const ext = (type.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '');
  const path = `poem/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const bucket = process.env.MEDIA_BUCKET || 'aksaraku-media';

  const { error } = await sb.storage
    .from(bucket)
    .upload(path, await file.arrayBuffer(), { contentType: type, upsert: false });
  if (error) {
    const msg = error.message.includes('not found')
      ? `Bucket "${bucket}" belum ada. Jalankan supabase-storage.sql di SQL Editor.`
      : error.message;
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const { data } = sb.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
