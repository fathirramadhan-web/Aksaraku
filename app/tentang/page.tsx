import { getSettings, getPoems } from '@/lib/store';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: 'Tentang Penulis',
    description: `Kenali penulis di balik ${s.siteName}. ${s.bio.slice(0, 150)}`,
  };
}

export default async function Tentang() {
  const [s, poems] = await Promise.all([getSettings(), getPoems()]);
  const published = poems.filter((p) => p.published);

  return (
    <div>
      <h1 style={{ fontFamily: 'Georgia, serif' }}>Tentang Penulis</h1>
      <div className="about-bio">
        {s.bio ? s.bio : 'Penulis belum menulis bio. Atur lewat menu Pengaturan di dashboard.'}
      </div>
      <div className="about-facts">
        <span>{published.length} sajak terbit di {s.siteName}</span>
      </div>
    </div>
  );
}
