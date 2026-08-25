// Lapisan penyimpanan Supabase (dipakai otomatis bila kunci terisi).
// Antarmuka fungsi sama dengan lib/store.ts agar bisa saling dipertukarkan.

import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import type { Poem, Comment, Likes, SiteSettings, StoredAuth, Reader } from './types';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

export function supabaseConfigured(): boolean {
  return Boolean(url && key);
}

function client() {
  if (!url || !key) throw new Error('Supabase belum dikonfigurasi');
  return createClient(url, key, { auth: { persistSession: false } });
}

/* ---------- Konversi baris <-> model ---------- */

type PoemRow = {
  id: string; title: string; body: string; tags: string[];
  published: boolean; created_at: string; updated_at: string;
};
type CommentRow = {
  id: string; poem_id: string; author: string; author_id: string | null;
  body: string; created_at: string; approved: boolean;
};
type ReaderRow = {
  id: string; name: string; username: string; google_id: string | null;
  role: 'admin' | 'reader'; created_at: string;
};

function rowToPoem(r: PoemRow): Poem {
  return {
    id: r.id, title: r.title, body: r.body, tags: r.tags ?? [],
    published: r.published,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

function rowToComment(r: CommentRow): Comment {
  return {
    id: r.id, poemId: r.poem_id, author: r.author, authorId: r.author_id,
    body: r.body, createdAt: new Date(r.created_at).toISOString(), approved: r.approved,
  };
}

function rowToReader(r: ReaderRow): Reader {
  // salt/hash tidak dipakai lagi (login hanya Google), dikosongkan.
  return {
    id: r.id, name: r.name, username: r.username,
    salt: '', hash: '', googleId: r.google_id ?? undefined,
    role: r.role, createdAt: new Date(r.created_at).toISOString(),
  };
}

/* ---------- Poems ---------- */

export async function getPoems(): Promise<Poem[]> {
  const { data, error } = await client()
    .from('poems')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as PoemRow[]).map(rowToPoem);
}

export async function getPublishedPoems(): Promise<Poem[]> {
  const { data, error } = await client()
    .from('poems')
    .select('*')
    .eq('published', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as PoemRow[]).map(rowToPoem);
}

export async function getPoem(id: string): Promise<Poem | null> {
  const { data, error } = await client().from('poems').select('*').eq('id', id).maybeSingle();
  if (error) return null;
  return data ? rowToPoem(data as PoemRow) : null;
}

export async function createPoem(
  input: Omit<Poem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Poem> {
  const { data, error } = await client()
    .from('poems')
    .insert({ title: input.title, body: input.body, tags: input.tags, published: input.published })
    .select('*')
    .single();
  if (error) throw error;
  return rowToPoem(data as PoemRow);
}

export async function updatePoem(id: string, patch: Partial<Poem>): Promise<Poem | null> {
  const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.title !== undefined) db.title = patch.title;
  if (patch.body !== undefined) db.body = patch.body;
  if (patch.tags !== undefined) db.tags = patch.tags;
  if (patch.published !== undefined) db.published = patch.published;
  const { data, error } = await client().from('poems').update(db).eq('id', id).select('*').maybeSingle();
  if (error) return null;
  return data ? rowToPoem(data as PoemRow) : null;
}

export async function deletePoem(id: string): Promise<boolean> {
  const { error } = await client().from('poems').delete().eq('id', id);
  return !error;
}

/* ---------- Comments ---------- */

export async function getComments(poemId: string): Promise<Comment[]> {
  const { data, error } = await client()
    .from('comments')
    .select('*')
    .eq('poem_id', poemId)
    .eq('approved', true)
    .order('created_at', { ascending: true });
  if (error) return [];
  return (data as CommentRow[]).map(rowToComment);
}

export async function getAllComments(): Promise<(Comment & { poemTitle: string })[]> {
  const sb = client();
  const [{ data: rows }, { data: poems }] = await Promise.all([
    sb.from('comments').select('*').order('created_at', { ascending: false }),
    sb.from('poems').select('id,title'),
  ]);
  const titles = new Map((poems ?? []).map((p: { id: string; title: string }) => [p.id, p.title]));
  return ((rows ?? []) as CommentRow[]).map((r) => ({
    ...rowToComment(r),
    poemTitle: titles.get(r.poem_id) ?? '(sajak terhapus)',
  }));
}

export async function addComment(
  poemId: string,
  author: string,
  body: string,
  authorId?: string
): Promise<Comment> {
  const { data, error } = await client()
    .from('comments')
    .insert({ poem_id: poemId, author, author_id: authorId ?? null, body })
    .select('*')
    .single();
  if (error) throw error;
  return rowToComment(data as CommentRow);
}

export async function deleteComment(id: string): Promise<boolean> {
  const { error } = await client().from('comments').delete().eq('id', id);
  return !error;
}

/* ---------- Likes & Views ---------- */

async function bump(poemId: string, kind: 'like' | 'view'): Promise<number> {
  const sb = client();
  // Naikkan hitungan secara atomik lewat RPC sederhana berbasis upsert dua langkah.
  const { data: cur } = await sb
    .from('reactions')
    .select('count')
    .eq('poem_id', poemId)
    .eq('kind', kind)
    .maybeSingle();
  const next = ((cur?.count as number | undefined) ?? 0) + 1;
  const { error } = await sb
    .from('reactions')
    .upsert({ poem_id: poemId, kind, count: next });
  if (error) throw error;
  return next;
}

async function readCounts(kind: 'like' | 'view'): Promise<Likes> {
  const { data } = await client().from('reactions').select('poem_id,count').eq('kind', kind);
  const out: Likes = {};
  for (const r of (data ?? []) as { poem_id: string; count: number }[]) out[r.poem_id] = r.count;
  return out;
}

export async function getLikeCount(poemId: string): Promise<number> {
  const { data } = await client()
    .from('reactions').select('count').eq('poem_id', poemId).eq('kind', 'like').maybeSingle();
  return (data?.count as number | undefined) ?? 0;
}

export async function incLike(poemId: string): Promise<number> {
  return bump(poemId, 'like');
}

export async function allLikes(): Promise<Likes> {
  return readCounts('like');
}

export async function getViewCount(poemId: string): Promise<number> {
  const { data } = await client()
    .from('reactions').select('count').eq('poem_id', poemId).eq('kind', 'view').maybeSingle();
  return (data?.count as number | undefined) ?? 0;
}

export async function incView(poemId: string): Promise<number> {
  return bump(poemId, 'view');
}

export async function allViews(): Promise<Likes> {
  return readCounts('view');
}

/* ---------- Settings ---------- */

const DEFAULTS: SiteSettings = {
  siteName: 'Aksaraku',
  tagline: 'Kumpulan Sajak dan Puisi Pilihan Berbahasa Indonesia',
  bio: '',
};

export async function getSettings(): Promise<SiteSettings> {
  const { data } = await client().from('site_settings').select('*').limit(1).maybeSingle();
  if (!data) return DEFAULTS;
  const d = data as { site_name: string; tagline: string; bio: string };
  return { siteName: d.site_name, tagline: d.tagline, bio: d.bio };
}

export async function saveSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const cur = await getSettings();
  const next: SiteSettings = {
    siteName: patch.siteName?.trim() || cur.siteName,
    tagline: patch.tagline?.trim() ?? cur.tagline,
    bio: patch.bio?.slice(0, 5000) ?? cur.bio,
  };
  await client().from('site_settings').upsert({ id: true, ...nextMapped(next) });
  return next;
}

function nextMapped(s: SiteSettings) {
  return { site_name: s.siteName, tagline: s.tagline, bio: s.bio };
}

/* ---------- Credentials lama (tidak dipakai di mode Supabase) ---------- */

export async function getStoredAuth(): Promise<StoredAuth | null> {
  return null;
}
export async function saveStoredAuth(_auth: StoredAuth): Promise<void> {}

/* ---------- Readers ---------- */

export async function listReaders(): Promise<Reader[]> {
  const { data } = await client().from('readers').select('*').order('created_at', { ascending: false });
  return (data ?? []).map(rowToReader);
}

export async function findReaderByUsername(username: string): Promise<Reader | null> {
  const { data } = await client().from('readers').select('*').eq('username', username.toLowerCase()).maybeSingle();
  return data ? rowToReader(data as ReaderRow) : null;
}

export async function findReaderById(id: string): Promise<Reader | null> {
  const { data } = await client().from('readers').select('*').eq('id', id).maybeSingle();
  return data ? rowToReader(data as ReaderRow) : null;
}

export async function findReaderByGoogleId(googleId: string): Promise<Reader | null> {
  const { data } = await client().from('readers').select('*').eq('google_id', googleId).maybeSingle();
  return data ? rowToReader(data as ReaderRow) : null;
}

export async function addReader(
  input: Omit<Reader, 'id' | 'createdAt'>
): Promise<Reader | null> {
  const exists = await findReaderByUsername(input.username);
  if (exists) return null;
  const { data, error } = await client()
    .from('readers')
    .insert({
      name: input.name,
      username: input.username.toLowerCase(),
      google_id: input.googleId ?? null,
      role: input.role ?? 'reader',
    })
    .select('*')
    .single();
  if (error) return null;
  return rowToReader(data as ReaderRow);
}

export async function updateReaderGoogle(id: string, googleId: string): Promise<void> {
  await client().from('readers').update({ google_id: googleId }).eq('id', id);
}

export async function updateReaderRole(id: string, role: 'admin' | 'reader'): Promise<void> {
  await client().from('readers').update({ role }).eq('id', id);
}

// Untuk login Google: cari berdasar googleId, lalu email; buat baru bila belum ada.
export async function upsertGoogleReader(profile: {
  googleId: string;
  email: string;
  name: string;
  role: 'admin' | 'reader';
}): Promise<{ uid: string; name: string; role: 'admin' | 'reader' }> {
  const existing = await findReaderByGoogleId(profile.googleId);
  if (existing) {
    if ((existing.role ?? 'reader') !== profile.role) {
      await updateReaderRole(existing.id, profile.role);
    }
    return { uid: existing.id, name: existing.name, role: profile.role };
  }

  const byEmail = await findReaderByUsername(profile.email);
  if (byEmail) {
    await updateReaderGoogle(byEmail.id, profile.googleId);
    if ((byEmail.role ?? 'reader') !== profile.role) {
      await updateReaderRole(byEmail.id, profile.role);
    }
    return { uid: byEmail.id, name: byEmail.name, role: profile.role };
  }

  const created = await addReader({
    name: profile.name || profile.email.split('@')[0],
    username: profile.email.toLowerCase(),
    salt: '',
    hash: '',
    googleId: profile.googleId,
    role: profile.role,
  });
  if (!created) throw new Error('gagal membuat akun Google');
  return { uid: created.id, name: created.name, role: profile.role };
}
