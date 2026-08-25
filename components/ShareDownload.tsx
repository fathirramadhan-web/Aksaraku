'use client';
import { useEffect, useState } from 'react';

interface Props {
  title: string;
  textBody: string;
  bodyHtml: string;
}

type Line = { text: string; font: string; color: string; lh: number; center?: boolean };
type Item =
  | { kind: 'lines'; lines: Line[] }
  | { kind: 'img'; img: HTMLImageElement; h: number; caption?: string };

export default function ShareDownload({ title, textBody, bodyHtml }: Props) {
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setUrl(window.location.href);
  }, []);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), 2600);
    return () => clearTimeout(t);
  }, [msg]);

  async function share() {
    setBusy(true);
    try {
      let file: File | null = null;
      try {
        const blob = await renderPng();
        file = new File([blob], `${slugify(title)}.png`, { type: 'image/png' });
      } catch {
        file = null;
      }

      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${title} - Aksaraku`,
          text: `Baca "${title}" di Aksaraku`,
        });
        return;
      }
      if (navigator.share) {
        await navigator.share({
          title: `${title} - Aksaraku`,
          text: textBody.slice(0, 220),
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMsg('Tautan tersalin');
    } catch {
      /* pengguna membatalkan */
    } finally {
      setBusy(false);
    }
  }

  async function downloadPng() {
    setBusy(true);
    try {
      const blob = await renderPng();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${slugify(title)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setMsg('Gambar sajak terunduh');
    } catch {
      setMsg('Gagal membuat gambar');
    } finally {
      setBusy(false);
    }
  }

  function slugify(s: string) {
    return (
      s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'sajak'
    );
  }

  // ---------- Mesin render kartu sajak (teks + gambar) ----------

  async function loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
      setTimeout(() => resolve(null), 8000);
    });
  }

  async function collectItems(W: number, PAD: number): Promise<Item[]> {
    const doc = new DOMParser().parseFromString(bodyHtml, 'text/html');
    const items: Item[] = [];
    const serif = 'Georgia, "Times New Roman", serif';

    const pushLines = (
      el: Element,
      font: string,
      color: string,
      lh: number,
      center = false
    ) => {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) return;
      const measure = mkMeasure(font, W - PAD * 2);
      const lines = wrap(text, measure).map<Line>((t) => ({
        text: t,
        font,
        color,
        lh,
        center,
      }));
      items.push({ kind: 'lines', lines });
    };

    const nodes = Array.from(doc.body.children);
    for (const el of nodes) {
      const tag = el.tagName.toLowerCase();

      if (tag === 'figure') {
        const im = el.querySelector('img');
        const cap = el.querySelector('figcaption')?.textContent?.trim();
        if (im?.getAttribute('src')) {
          const loaded = await loadImage(im.getAttribute('src')!);
          if (loaded) {
            const w = W - PAD * 2;
            const h = Math.round((loaded.naturalHeight / loaded.naturalWidth) * w);
            items.push({ kind: 'img', img: loaded, h, caption: cap || undefined });
            continue;
          }
        }
        pushLines(el, `400 ${30}px ${serif}`, '#2c2c2c', 52);
        continue;
      }

      if (tag === 'img') {
        const src = el.getAttribute('src');
        if (src) {
          const loaded = await loadImage(src);
          if (loaded) {
            const w = W - PAD * 2;
            const h = Math.round((loaded.naturalHeight / loaded.naturalWidth) * w);
            items.push({ kind: 'img', img: loaded, h });
            continue;
          }
        }
        continue;
      }

      if (tag === 'h2') pushLines(el, `700 ${44}px ${serif}`, '#1a1a1a', 62);
      else if (tag === 'h3') pushLines(el, `700 ${36}px ${serif}`, '#1a1a1a', 54);
      else if (tag === 'blockquote')
        pushLines(el, `italic 400 ${30}px ${serif}`, '#555', 52);
      else if (tag === 'pre')
        pushLines(el, `400 ${24}px Consolas, Monaco, monospace`, '#eaeaea', 40);
      else pushLines(el, `400 ${30}px ${serif}`, '#2c2c2c', 52);

      // jeda antar blok
      items.push({
        kind: 'lines',
        lines: [{ text: '', font: '', color: '', lh: 26 }],
      });
    }

    while (items.length) {
      const last = items[items.length - 1];
      if (last.kind === 'lines' && last.lines.length === 1 && !last.lines[0].text)
        items.pop();
      else break;
    }
    return items;
  }

  async function renderPng(): Promise<Blob> {
    const scale = 2;
    const W = 1080 * scale;
    const PAD = 96 * scale;
    const serif = 'Georgia, "Times New Roman", serif';
    const contentW = W - PAD * 2;

    // Judul diukur dulu
    const titleFont = `700 ${56 * scale}px ${serif}`;
    const titleLines = wrap(title, mkMeasure(titleFont, contentW));

    const items = await collectItems(W, PAD);
    let totalH = 0;
    for (const it of items) {
      if (it.kind === 'lines')
        totalH += it.lines.reduce((a, l) => a + l.lh * scale, 0);
      else totalH += it.h + (it.caption ? 46 * scale : 34 * scale);
    }

    const headerH = PAD + 30 * scale + titleLines.length * 66 * scale + 66 * scale;
    const H = Math.round(headerH + totalH + 150 * scale);

    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d')!;

    // Latar krem hangat
    ctx.fillStyle = '#faf6ef';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';

    // Judul
    ctx.fillStyle = '#1a1a1a';
    ctx.font = titleFont;
    let y = PAD + 30 * scale;
    for (const line of titleLines) {
      ctx.fillText(line, PAD, y);
      y += 66 * scale;
    }

    // Garis aksen
    ctx.fillRect(PAD, y - 18 * scale, 120 * scale, 5 * scale);
    y += 48 * scale;

    // Isi: teks & gambar
    for (const it of items) {
      if (it.kind === 'lines') {
        for (const l of it.lines) {
          y += l.lh * scale;
          if (!l.text) continue;
          ctx.fillStyle = l.color;
          ctx.font = l.font;
          if (l.center) ctx.fillText(l.text, (W - ctx.measureText(l.text).width) / 2, y);
          else ctx.fillText(l.text, PAD, y);
        }
      } else {
        // Bingkai halus di belakang gambar
        ctx.save();
        roundRect(ctx, PAD - 6 * scale, y - 6 * scale, contentW + 12 * scale, it.h + 12 * scale, 16 * scale);
        ctx.strokeStyle = '#e7dfcf';
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
        ctx.drawImage(it.img, PAD, y, contentW, it.h);
        y += it.h + 14 * scale;
        if (it.caption) {
          ctx.fillStyle = '#9a917f';
          ctx.font = `italic 400 ${22 * scale}px ${serif}`;
          ctx.textAlign = 'center';
          ctx.fillText(it.caption.slice(0, 90), W / 2, y + 20 * scale);
          ctx.textAlign = 'left';
          y += 32 * scale;
        }
        y += 20 * scale;
        ctx.restore();
      }
    }

    // Footer
    ctx.fillStyle = '#9a917f';
    ctx.font = `400 ${24 * scale}px -apple-system, Segoe UI, sans-serif`;
    ctx.fillText('Aksaraku', PAD, H - 70 * scale);

    return await new Promise<Blob>((resolve, reject) =>
      cv.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png')
    );
  }

  function roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function mkMeasure(font: string, maxW: number) {
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d')!;
    ctx.font = font;
    return (word: string) => ctx.measureText(word).width <= maxW;
  }

  function wrap(text: string, fits: (w: string) => boolean): string[] {
    if (fits(text)) return [text];
    const words = text.split(/\s+/);
    const out: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (fits(test) || !cur) cur = test;
      else {
        out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  return (
    <div className="share-row">
      <button type="button" className="pill-btn" onClick={share} disabled={busy}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.6" y1="10.7" x2="15.4" y2="6.3" />
          <line x1="8.6" y1="13.3" x2="15.4" y2="17.7" />
        </svg>
        Bagikan
      </button>
      <button type="button" className="pill-btn" onClick={downloadPng} disabled={busy}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Unduh
      </button>
      {msg && <span className="share-msg">{msg}</span>}
    </div>
  );
}
