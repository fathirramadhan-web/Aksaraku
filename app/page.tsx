import { getSettings, getPublishedPoems } from '@/lib/store';
import { getSession } from '@/lib/auth';
import Landing from '@/components/Landing';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [settings, poems, session] = await Promise.all([
    getSettings(),
    getPublishedPoems(),
    getSession(),
  ]);
  const featured = poems.slice(0, 3).map((p) => ({ id: p.id, title: p.title }));

  return (
    <Landing
      siteName={settings.siteName}
      tagline={settings.tagline}
      bio={settings.bio}
      featured={featured}
      authed={session !== null}
    />
  );
}
