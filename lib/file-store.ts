import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Poem, Comment, Likes, SiteSettings, StoredAuth, Reader } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const POEMS_FILE = path.join(DATA_DIR, 'poems.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');
const LIKES_FILE = path.join(DATA_DIR, 'likes.json');
const VIEWS_FILE = path.join(DATA_DIR, 'views.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
const READERS_FILE = path.join(DATA_DIR, 'readers.json');

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown) {
  await ensureDir();
  const tmp = file + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

// Serialize writes so concurrent requests don't clobber the file.
let chain: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.then(() => {}, () => {});
  return run;
}

/* ---------- Poems ---------- */

export async function getPoems(): Promise<Poem[]> {
  const poems = await readJson<Poem[]>(POEMS_FILE, []);
  return poems.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPublishedPoems(): Promise<Poem[]> {
  const poems = await getPoems();
  return poems.filter((p) => p.published);
}

export async function getPoem(id: string): Promise<Poem | null> {
  const poems = await readJson<Poem[]>(POEMS_FILE, []);
  return poems.find((p) => p.id === id) ?? null;
}

export async function createPoem(
  input: Omit<Poem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Poem> {
  return withLock(async () => {
    const poems = await readJson<Poem[]>(POEMS_FILE, []);
    const now = new Date().toISOString();
    const poem: Poem = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...input };
    poems.push(poem);
    await writeJson(POEMS_FILE, poems);
    return poem;
  });
}

export async function updatePoem(id: string, patch: Partial<Poem>): Promise<Poem | null> {
  return withLock(async () => {
    const poems = await readJson<Poem[]>(POEMS_FILE, []);
    const idx = poems.findIndex((p) => p.id === id);
    if (idx < 0) return null;
    poems[idx] = { ...poems[idx], ...patch, id: poems[idx].id, updatedAt: new Date().toISOString() };
    await writeJson(POEMS_FILE, poems);
    return poems[idx];
  });
}

export async function deletePoem(id: string): Promise<boolean> {
  return withLock(async () => {
    const poems = await readJson<Poem[]>(POEMS_FILE, []);
    const next = poems.filter((p) => p.id !== id);
    if (next.length === poems.length) return false;
    await writeJson(POEMS_FILE, next);
    const comments = await readJson<Comment[]>(COMMENTS_FILE, []);
    await writeJson(COMMENTS_FILE, comments.filter((c) => c.poemId !== id));
    for (const file of [LIKES_FILE, VIEWS_FILE]) {
      const rec = await readJson<Likes>(file, {});
      delete rec[id];
      await writeJson(file, rec);
    }
    return true;
  });
}

/* ---------- Comments ---------- */

export async function getComments(poemId: string): Promise<Comment[]> {
  const all = await readJson<Comment[]>(COMMENTS_FILE, []);
  return all
    .filter((c) => c.poemId === poemId && c.approved)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getAllComments(): Promise<(Comment & { poemTitle: string })[]> {
  const [all, poems] = await Promise.all([
    readJson<Comment[]>(COMMENTS_FILE, []),
    readJson<Poem[]>(POEMS_FILE, []),
  ]);
  const titles = new Map(poems.map((p) => [p.id, p.title]));
  return all
    .map((c) => ({ ...c, poemTitle: titles.get(c.poemId) ?? '(sajak terhapus)' }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addComment(
  poemId: string,
  author: string,
  body: string,
  authorId?: string
): Promise<Comment> {
  return withLock(async () => {
    const comments = await readJson<Comment[]>(COMMENTS_FILE, []);
    const c: Comment = {
      id: crypto.randomUUID(),
      poemId,
      author,
      authorId: authorId ?? null,
      body,
      createdAt: new Date().toISOString(),
      approved: true,
    } as Comment;
    comments.push(c);
    await writeJson(COMMENTS_FILE, comments);
    return c;
  });
}

export async function deleteComment(id: string): Promise<boolean> {
  return withLock(async () => {
    const all = await readJson<Comment[]>(COMMENTS_FILE, []);
    const next = all.filter((c) => c.id !== id);
    if (next.length === all.length) return false;
    await writeJson(COMMENTS_FILE, next);
    return true;
  });
}

/* ---------- Likes ---------- */

export async function getLikeCount(poemId: string): Promise<number> {
  const likes = await readJson<Likes>(LIKES_FILE, {});
  return likes[poemId] ?? 0;
}

export async function incLike(poemId: string): Promise<number> {
  return withLock(async () => {
    const likes = await readJson<Likes>(LIKES_FILE, {});
    likes[poemId] = (likes[poemId] ?? 0) + 1;
    await writeJson(LIKES_FILE, likes);
    return likes[poemId];
  });
}

export async function allLikes(): Promise<Likes> {
  return readJson<Likes>(LIKES_FILE, {});
}

/* ---------- Views ---------- */

export async function getViewCount(poemId: string): Promise<number> {
  const views = await readJson<Likes>(VIEWS_FILE, {});
  return views[poemId] ?? 0;
}

export async function incView(poemId: string): Promise<number> {
  return withLock(async () => {
    const views = await readJson<Likes>(VIEWS_FILE, {});
    views[poemId] = (views[poemId] ?? 0) + 1;
    await writeJson(VIEWS_FILE, views);
    return views[poemId];
  });
}

export async function allViews(): Promise<Likes> {
  return readJson<Likes>(VIEWS_FILE, {});
}

/* ---------- Site settings ---------- */

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'Sajak',
  tagline: 'Kumpulan sajak',
  bio: '',
};

export async function getSettings(): Promise<SiteSettings> {
  const saved = await readJson<Partial<SiteSettings>>(SETTINGS_FILE, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  return withLock(async () => {
    const cur = await getSettings();
    const next: SiteSettings = { ...cur };
    if (typeof patch.siteName === 'string' && patch.siteName.trim()) next.siteName = patch.siteName.trim();
    if (typeof patch.tagline === 'string') next.tagline = patch.tagline.trim();
    if (typeof patch.bio === 'string') next.bio = patch.bio.slice(0, 5000);
    await writeJson(SETTINGS_FILE, next);
    return next;
  });
}

/* ---------- Credentials override (disimpan di data/auth.json) ---------- */

export async function getStoredAuth(): Promise<StoredAuth | null> {
  return readJson<StoredAuth | null>(AUTH_FILE, null);
}

export async function saveStoredAuth(auth: StoredAuth): Promise<void> {
  await writeJson(AUTH_FILE, auth);
}

/* ---------- Readers (pembaca terdaftar) ---------- */

export async function listReaders(): Promise<Reader[]> {
  return readJson<Reader[]>(READERS_FILE, []);
}

export async function findReaderByUsername(username: string): Promise<Reader | null> {
  const readers = await listReaders();
  const u = username.toLowerCase();
  return readers.find((r) => r.username.toLowerCase() === u) ?? null;
}

export async function findReaderById(id: string): Promise<Reader | null> {
  const readers = await listReaders();
  return readers.find((r) => r.id === id) ?? null;
}

export async function findReaderByGoogleId(googleId: string): Promise<Reader | null> {
  const readers = await listReaders();
  return readers.find((r) => r.googleId === googleId) ?? null;
}

// Tautkan akun lama ke login Google.
export async function updateReaderGoogle(id: string, googleId: string): Promise<void> {
  await withLock(async () => {
    const readers = await listReaders();
    const idx = readers.findIndex((r) => r.id === id);
    if (idx < 0) return;
    readers[idx] = { ...readers[idx], googleId };
    await writeJson(READERS_FILE, readers);
  });
}

export async function updateReaderRole(id: string, role: 'admin' | 'reader'): Promise<void> {
  await withLock(async () => {
    const readers = await listReaders();
    const idx = readers.findIndex((r) => r.id === id);
    if (idx < 0) return;
    readers[idx] = { ...readers[idx], role };
    await writeJson(READERS_FILE, readers);
  });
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
    const role = existing.role ?? 'reader';
    if (role !== profile.role) await updateReaderRole(existing.id, profile.role);
    return { uid: existing.id, name: existing.name, role: profile.role };
  }

  const byEmail = await findReaderByUsername(profile.email);
  if (byEmail) {
    await updateReaderGoogle(byEmail.id, profile.googleId);
    const oldRole = byEmail.role ?? 'reader';
    if (oldRole !== profile.role) await updateReaderRole(byEmail.id, profile.role);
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

// Return null jika username sudah dipakai.
export async function addReader(input: Omit<Reader, 'id' | 'createdAt'>): Promise<Reader | null> {
  return withLock(async () => {
    const readers = await listReaders();
    const u = input.username.toLowerCase();
    if (readers.some((r) => r.username.toLowerCase() === u)) return null;
    const reader: Reader = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...input,
    };
    readers.push(reader);
    await writeJson(READERS_FILE, readers);
    return reader;
  });
}
