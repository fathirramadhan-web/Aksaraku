// Pintu penyimpanan tunggal: otomatis memilih Supabase bila kunci terisi di .env,
// selain itu memakai file JSON lokal. Semua modul lain hanya mengimpor dari sini.

import * as fileStore from './file-store';
import * as sbStore from './supabase-store';
import type { Poem, Comment, Likes, SiteSettings, StoredAuth, Reader } from './types';

export function supabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY));
}

type Backend = typeof fileStore;

function backend(): Backend {
  if (supabaseConfigured()) {
    return sbStore as unknown as Backend;
  }
  return fileStore;
}

/* Poems */
export const getPoems = () => backend().getPoems();
export const getPublishedPoems = () => backend().getPublishedPoems();
export const getPoem = (id: string) => backend().getPoem(id);
export const createPoem: Backend['createPoem'] = (input) => backend().createPoem(input);
export const updatePoem: Backend['updatePoem'] = (id, patch) => backend().updatePoem(id, patch);
export const deletePoem = (id: string) => backend().deletePoem(id);

/* Comments */
export const getComments = (poemId: string) => backend().getComments(poemId);
export const getAllComments = () => backend().getAllComments();
export const addComment: Backend['addComment'] = (poemId, author, body, authorId) =>
  backend().addComment(poemId, author, body, authorId);
export const deleteComment = (id: string) => backend().deleteComment(id);

/* Likes & Views */
export const getLikeCount = (poemId: string) => backend().getLikeCount(poemId);
export const incLike = (poemId: string) => backend().incLike(poemId);
export const allLikes = () => backend().allLikes();
export const getViewCount = (poemId: string) => backend().getViewCount(poemId);
export const incView = (poemId: string) => backend().incView(poemId);
export const allViews = () => backend().allViews();

/* Settings */
export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'Aksaraku',
  tagline: 'Kumpulan Sajak dan Puisi Pilihan Berbahasa Indonesia',
  bio: '',
};
export const getSettings = () => backend().getSettings();
export const saveSettings: Backend['saveSettings'] = (patch) => backend().saveSettings(patch);

/* Legacy credentials */
export const getStoredAuth = () => backend().getStoredAuth();

/* Readers */
export const listReaders = () => backend().listReaders();
export const findReaderByUsername = (u: string) => backend().findReaderByUsername(u);
export const findReaderById = (id: string) => backend().findReaderById(id);
export const findReaderByGoogleId = (g: string) => backend().findReaderByGoogleId(g);
export const addReader: Backend['addReader'] = (input) => backend().addReader(input);
export const updateReaderGoogle = (id: string, g: string) => backend().updateReaderGoogle(id, g);
export const updateReaderRole = (id: string, r: 'admin' | 'reader') => backend().updateReaderRole(id, r);
export const upsertGoogleReader: Backend['upsertGoogleReader'] = (p) => backend().upsertGoogleReader(p);

/* Tipe diekspor ulang agar impor lama tetap jalan */
export type { Poem, Comment, Likes, SiteSettings, StoredAuth, Reader };
