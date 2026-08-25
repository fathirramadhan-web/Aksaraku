import Link from 'next/link';
import { getPublishedPoems, allLikes, allViews } from '@/lib/store';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Arsip Sajak',
  description:
    'Arsip lengkap seluruh sajak dan puisi yang pernah terbit: daftar per tahun dengan waktu baca dan jumlah pembaca.',
};

function fmt(d: string) {
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function readMinutes(body: string) {
  const w = body.trim() ? body.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(w / 200));
}

export default async function Arsip() {
  const [poems, likes, views] = await Promise.all([
    getPublishedPoems(),
    allLikes(),
    allViews(),
  ]);

  // Kelompokkan per tahun
  const byYear = new Map<string, typeof poems>();
  for (const p of poems) {
    const y = p.createdAt.slice(0, 4);
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(p);
  }
  const years = Array.from(byYear.keys()).sort((a, b) => b.localeCompare(a));

  return (
    <div>
      <h1 style={{ fontFamily: 'Georgia, serif' }}>Arsip</h1>
      {poems.length === 0 ? (
        <p className="empty">Belum ada sajak terbit.</p>
      ) : (
        years.map((y) => (
          <section key={y} style={{ marginBottom: 28 }}>
            <h3 style={{ fontFamily: 'Georgia, serif' }}>{y}</h3>
            {byYear.get(y)!.map((p) => (
              <div key={p.id} className="archive-row">
                <Link href={`/puisi/${p.id}`}>
                  <strong>{p.title}</strong>
                </Link>
                <span className="archive-meta">{fmt(p.createdAt)}</span>
                <span className="archive-stats">
                  {readMinutes(p.body)} mnt | {views[p.id] ?? 0} dibaca |{' '}
                  {likes[p.id] ?? 0} suka
                </span>
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
