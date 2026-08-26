import { describe, it, expect } from 'vitest';
import { sanitizePoemHtml, htmlToText } from '@/lib/sanitize';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/csrf';

/* ---------- sanitize ---------- */

describe('sanitizePoemHtml', () => {
  it('membuang tag script', () => {
    const out = sanitizePoemHtml('<p>Halo</p><script>alert(1)</script>');
    expect(out).not.toContain('script');
    expect(out).not.toContain('alert');
    expect(out).toContain('<p>Halo</p>');
  });

  it('membuang event handler', () => {
    const out = sanitizePoemHtml('<p onclick="evil()">Teks</p>');
    expect(out).not.toContain('onclick');
    expect(out).not.toContain('evil');
  });

  it('membuang javascript: URL', () => {
    const out = sanitizePoemHtml('<a href="javascript:alert(1)">klik</a>');
    expect(out).not.toContain('javascript:');
  });

  it('hanya mengizinkan iframe YouTube embed', () => {
    const ok = sanitizePoemHtml('<iframe src="https://www.youtube.com/embed/abc123"></iframe>');
    expect(ok).toContain('youtube.com/embed/abc123');

    const evil = sanitizePoemHtml('<iframe src="https://evil.example/x"></iframe>');
    expect(evil).toBe('');
  });

  it('membuang tag form/input/button', () => {
    const out = sanitizePoemHtml('<form action="/steal"><input name="x"><button>go</button></form><p>ok</p>');
    expect(out).not.toMatch(/form|input|button/i);
    expect(out).toContain('ok');
  });

  it('menyaring style ke properti visual yang aman', () => {
    const out = sanitizePoemHtml('<p style="color:red;position:fixed;top:0">X</p>');
    expect(out).toContain('color:red');
    expect(out).not.toContain('position');
  });

  it('membuang atribut contenteditable', () => {
    const out = sanitizePoemHtml('<figcaption contenteditable="true">caption</figcaption>');
    expect(out).not.toContain('contenteditable');
  });

  it('src img hanya http(s) atau data:image', () => {
    expect(sanitizePoemHtml('<img src="https://x.com/a.jpg">')).toContain('https://x.com/a.jpg');
    expect(sanitizePoemHtml('<img src="data:image/png;base64,AAA">')).toContain('data:image/');
    expect(sanitizePoemHtml('<img src="file:///c:/x.jpg">')).not.toContain('file:');
  });

  it('input non-string atau terlalu panjang -> kosong', () => {
    expect(sanitizePoemHtml(undefined as unknown as string)).toBe('');
    expect(sanitizePoemHtml('x'.repeat(200001))).toBe('');
  });

  it('mem pertahankan format sajak umum', () => {
    const src = '<h2>Bab</h2><blockquote>kutipan</blockquote><p style="text-align: center;">tengah</p><hr>';
    const out = sanitizePoemHtml(src);
    expect(out).toContain('<h2>');
    expect(out).toContain('<blockquote>');
    expect(out).toContain('text-align: center');
    expect(out).toContain('<hr>');
  });
});

describe('htmlToText', () => {
  it('mengubah blok jadi baris baru dan membuang tag', () => {
    expect(htmlToText('<p>satu</p><p>dua</p>')).toBe('satu\n\ndua');
    expect(htmlToText('baris<br/>dua')).toBe('baris\ndua');
  });

  it('mendekode entitas umum', () => {
    expect(htmlToText('&amp; &lt;b&gt; &quot;x&quot; &#39;y&#39; z')).toBe(`& <b> "x" 'y' z`);
  });
});

/* ---------- rate limit ---------- */

describe('rateLimit', () => {
  it('mengizinkan sampai batas lalu menolak dengan retryAfter', () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 5; i++) {
      expect(rateLimit(key, 5, 60_000).ok).toBe(true);
    }
    const blocked = rateLimit(key, 5, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(blocked.retryAfter).toBeLessThanOrEqual(60);
  });

  it('kunci berbeda tidak saling memengaruhi', () => {
    expect(rateLimit(`a-${Math.random()}`, 1, 1000).ok).toBe(true);
    expect(rateLimit(`b-${Math.random()}`, 1, 1000).ok).toBe(true);
  });
});

describe('clientIp', () => {
  it('mengambil IP pertama dari x-forwarded-for', () => {
    const req = new Request('http://x/', {
      headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' },
    });
    expect(clientIp(req)).toBe('1.2.3.4');
  });

  it('fallback ke x-real-ip lalu local', () => {
    expect(clientIp(new Request('http://x/', { headers: { 'x-real-ip': '9.9.9.9' } }))).toBe('9.9.9.9');
    expect(clientIp(new Request('http://x/'))).toBe('local');
  });
});

/* ---------- csrf ---------- */

describe('sameOrigin', () => {
  it('origin sama -> true', () => {
    const req = new Request('http://localhost:3000/api/x', {
      headers: { origin: 'http://localhost:3000', host: 'localhost:3000' },
    });
    expect(sameOrigin(req)).toBe(true);
  });

  it('origin beda -> false', () => {
    const req = new Request('http://localhost:3000/api/x', {
      headers: { origin: 'https://evil.example', host: 'localhost:3000' },
    });
    expect(sameOrigin(req)).toBe(false);
  });

  it('tanpa origin (non-browser) -> true', () => {
    expect(sameOrigin(new Request('http://x/api'))).toBe(true);
  });

  it('origin rusak -> false', () => {
    const req = new Request('http://x/api', {
      headers: { origin: 'bukan-url:::', host: 'x' },
    });
    expect(sameOrigin(req)).toBe(false);
  });
});
