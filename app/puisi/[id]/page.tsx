import { getPoem, getComments, getLikeCount, getViewCount } from '@/lib/store';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getSession } from '@/lib/auth';
import { htmlToText } from '@/lib/sanitize';
import LikeButton from '@/components/LikeButton';
import CommentSection from '@/components/CommentSection';
import ViewTracker from '@/components/ViewTracker';
import ShareDownload from '@/components/ShareDownload';

export const dynamic = 'force-dynamic';

function fmt(d: string) {
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function readMinutes(body: string) {
  const text = htmlToText(body);
  const w = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(w / 200));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const poem = await getPoem(id);
  if (!poem) return { title: 'Sajak tidak ditemukan' };
  const excerpt = htmlToText(poem.body).replace(/\s+/g, ' ').slice(0, 155);
  return {
    title: poem.title,
    description: `${poem.title} - sajak berbahasa Indonesia. ${excerpt}`,
    keywords: ['sajak', 'puisi', 'aksaraku'],
    openGraph: {
      title: poem.title,
      description: excerpt,
      type: 'article',
    },
  };
}

export default async function PoemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const poem = await getPoem(id);
  if (!poem || !poem.published) notFound();

  // Gerbang: isi sajak hanya untuk yang sudah masuk (admin atau pembaca).
  const session = await getSession();
  if (!session) {
    return (
      <div className="gate">
        <h1 style={{ fontFamily: 'Georgia, serif', marginTop: 0 }}>{poem.title}</h1>
        <p className="meta" style={{ color: 'var(--muted)', fontSize: 13 }}>
          {fmt(poem.createdAt)} | {readMinutes(poem.body)} menit baca
        </p>
        <div className="locked">
          <p>Baca penuh sajak ini setelah masuk lewat Google. Gratis, sekali ketukan.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a className="btn google-btn" href="/api/auth/google">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8H1.3v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8L20.1 3A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8z" />
              </svg>
              Masuk dengan Google
            </a>
          </div>
        </div>
      </div>
    );
  }

  const comments = await getComments(id);
  const likes = await getLikeCount(id);
  const views = await getViewCount(id);

  return (
    <article className="poem-detail">
      <ViewTracker poemId={poem.id} />
      <Link href="/puisi" className="back-link">Kembali</Link>
      <h1 className="poem-title">{poem.title}</h1>
      <div className="poem-meta">
        <span>{fmt(poem.createdAt)}</span>
        <span className="sep" aria-hidden>&middot;</span>
        <span>{readMinutes(poem.body)} menit baca</span>
        <span className="sep" aria-hidden>&middot;</span>
        <span>{views} dibaca</span>
      </div>
      <div className="poem-body poem-body-rich" dangerouslySetInnerHTML={{ __html: poem.body }} />
      <div className="poem-actions">
        <LikeButton poemId={poem.id} initial={likes} viewerName={session.name || null} />
        <ShareDownload title={poem.title} textBody={htmlToText(poem.body)} bodyHtml={poem.body} />
      </div>
      <CommentSection poemId={poem.id} comments={comments} viewerName={session.name || null} />
    </article>
  );
}
