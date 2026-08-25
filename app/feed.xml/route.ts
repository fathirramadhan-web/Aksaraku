import { getPublishedPoems, getSettings } from '@/lib/store';
import { htmlToText } from '@/lib/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function GET(): Promise<Response> {
  const base = (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const [settings, poems] = await Promise.all([getSettings(), getPublishedPoems()]);
  const items = poems
    .map((p) => {
      const excerpt = htmlToText(p.body).replace(/\s+/g, ' ').slice(0, 200);
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${base}/puisi/${p.id}</link>
      <guid isPermaLink="true">${base}/puisi/${p.id}</guid>
      <pubDate>${new Date(p.createdAt).toUTCString()}</pubDate>
      <description>${esc(excerpt)}</description>
    </item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(settings.siteName)}</title>
    <link>${base}</link>
    <description>${esc(settings.tagline)}</description>
    <language>id-ID</language>
${items}
  </channel>
</rss>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
