import Link from 'next/link';
import SearchBar from '@/components/SearchBar';
import { getPublishedPoems, allLikes } from '@/lib/store';
import { htmlToText } from '@/lib/sanitize';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kumpulan Sajak dan Puisi',
  description:
    'Jelajahi kumpulan sajak dan puisi berbahasa Indonesia. Cari berdasarkan judul atau isi sajak.',
};

function excerpt(t: string) {
  const flat = htmlToText(t).replace(/\s+/g, ' ');
  return flat.slice(0, 160) + (flat.length > 160 ? '...' : '');
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default async function DaftarPuisi({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const all = await getPublishedPoems();
  const likes = await allLikes();

  let poems = all;
  if (q) {
    const t = q.toLowerCase();
    poems = poems.filter(
      (p) => p.title.toLowerCase().includes(t) || p.body.toLowerCase().includes(t)
    );
  }

  return (
    <div>
      <SearchBar initial={q || ''} />

      {poems.length === 0 ? (
        <p className="empty">
          {q ? `Tidak ada hasil untuk "${q}".` : 'Belum ada sajak terbit.'}
        </p>
      ) : (
        poems.map((p) => (
          <article key={p.id} className="poem-card">
            <Link href={`/puisi/${p.id}`}>
              <h2>{p.title}</h2>
            </Link>
            <div className="excerpt">{excerpt(p.body)}</div>
            <div className="meta">
              <span>{fmt(p.createdAt)}</span>
              <span>Suka {likes[p.id] ?? 0}</span>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
