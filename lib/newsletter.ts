// Newsletter: daftar langganan email + kirim notifikasi sajak baru.
// Penyimpanan: tabel newsletter_subscribers di Supabase bila terkonfigurasi,
// selain itu file data/newsletter.json.
// Pengiriman email memakai Resend bila RESEND_API_KEY tersedia; kalau tidak,
// antrean email hanya dicatat di log agar fitur tetap aman dinyalakan.

import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_FILE = path.join(process.cwd(), 'data', 'newsletter.json');

export interface Subscriber {
  email: string;
  token: string; // token berhenti langganan
  createdAt: string;
}

function supabaseReady(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function sb() {
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

async function readLocal(): Promise<Subscriber[]> {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, 'utf8')) as Subscriber[];
  } catch {
    return [];
  }
}

async function writeLocal(list: Subscriber[]) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(list, null, 2), 'utf8');
  await fs.rename(tmp, DATA_FILE);
}

export async function subscribe(emailRaw: string): Promise<Subscriber | null> {
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (supabaseReady()) {
    const s = await sb();
    const { data } = await s
      .from('newsletter_subscribers')
      .select('email')
      .eq('email', email)
      .maybeSingle();
    if (data) return null;
    const token = crypto.randomBytes(16).toString('hex');
    const { error } = await s
      .from('newsletter_subscribers')
      .insert({ email, token });
    if (error) throw error;
    return { email, token, createdAt: new Date().toISOString() };
  }
  const list = await readLocal();
  if (list.some((x) => x.email === email)) return null;
  const sub: Subscriber = {
    email,
    token: crypto.randomBytes(16).toString('hex'),
    createdAt: new Date().toISOString(),
  };
  list.push(sub);
  await writeLocal(list);
  return sub;
}

export async function unsubscribe(token: string): Promise<boolean> {
  if (supabaseReady()) {
    const s = await sb();
    const { error, count } = await s
      .from('newsletter_subscribers')
      .delete({ count: 'exact' })
      .eq('token', token);
    return !error && (count ?? 0) > 0;
  }
  const list = await readLocal();
  const next = list.filter((x) => x.token !== token);
  if (next.length === list.length) return false;
  await writeLocal(next);
  return true;
}

async function listSubscribers(): Promise<string[]> {
  if (supabaseReady()) {
    const s = await sb();
    const { data } = await s.from('newsletter_subscribers').select('email');
    return ((data ?? []) as { email: string }[]).map((r) => r.email);
  }
  return (await readLocal()).map((x) => x.email);
}

async function sendEmails(to: string[], subject: string, html: string): Promise<number> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM || 'Aksaraku <onboarding@resend.dev>';
  if (!key) {
    console.log(`[newsletter] RESEND_API_KEY belum ada. Akan dikirim ke ${to.length} langganan: ${subject}`);
    return to.length;
  }
  let sent = 0;
  // Kirim per batch 50 penerima (batas wajar BCC Resend).
  for (let i = 0; i < to.length; i += 50) {
    const batch = to.slice(i, i + 50);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        bcc: batch,
        subject,
        html,
      }),
    });
    if (res.ok) sent += batch.length;
    else console.error('[newsletter] gagal kirim batch:', res.status, await res.text());
  }
  return sent;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Dipanggil saat sebuah sajak baru dipublikasikan.
export async function notifyNewPoem(poem: {
  id: string;
  title: string;
  body: string;
}): Promise<number> {
  try {
    const to = await listSubscribers();
    if (!to.length) return 0;
    const base = (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    const excerpt = stripHtml(poem.body).slice(0, 400);
    const link = `${base}/puisi/${poem.id}`;
    const html = `
      <div style="font-family:Georgia,serif;max-width:560px;margin:auto">
        <h2 style="margin-bottom:4px">${poem.title}</h2>
        <p style="color:#777;font-size:13px;margin-top:0">Sajak baru di Aksaraku</p>
        <p style="white-space:pre-wrap;line-height:1.8">${excerpt}${stripHtml(poem.body).length > 400 ? '...' : ''}</p>
        <p><a href="${link}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Baca selengkapnya</a></p>
      </div>`;
    return await sendEmails(to, `Sajak baru: ${poem.title}`, html);
  } catch (err) {
    // Notifikasi tidak boleh menggagalkan publikasi sajak.
    console.error('[newsletter] notifyNewPoem gagal:', err);
    return 0;
  }
}
