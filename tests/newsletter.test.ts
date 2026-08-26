import { describe, it, expect } from 'vitest';
import {
  subscribe,
  unsubscribe,
  type Subscriber,
} from '@/lib/newsletter';

// Uji unit newsletter memakai Supabase sungguhan (env .env) karena
// lib ini menempel langsung pada backend; email tes dibersihkan di akhir.
// Jalankan: npx vitest run

require('fs').readFileSync('.env', 'utf8')
  .split(/\r?\n/)
  .filter((l: string) => l.includes('=') && !l.startsWith('#'))
  .forEach((l: string) => {
    const i = l.indexOf('=');
    process.env[l.slice(0, i).trim()] = l.slice(i + 1).trim();
  });

const TEST_EMAIL = `vitest-${Date.now()}@example.com`;

describe('newsletter (Supabase)', () => {
  let token = '';

  it('menolak email tidak valid', async () => {
    expect(await subscribe('bukan-email')).toBeNull();
    expect(await subscribe('')).toBeNull();
  });

  it('menerima email valid dan menyimpannya', async () => {
    const sub: Subscriber | null = await subscribe(TEST_EMAIL);
    expect(sub).not.toBeNull();
    expect(sub!.email).toBe(TEST_EMAIL);
    expect(sub!.token).toMatch(/^[0-9a-f]{32}$/);
    token = sub!.token;
  });

  it('menolak duplikat', async () => {
    expect(await subscribe(TEST_EMAIL)).toBeNull();
  });

  it('unsubscribe dengan token menghapus langganan', async () => {
    expect(await unsubscribe(token)).toBe(true);
    // token sudah tak ada -> false lagi
    expect(await unsubscribe(token)).toBe(false);
  });
});
