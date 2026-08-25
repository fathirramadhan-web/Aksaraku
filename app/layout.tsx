import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/store';
import { getSession } from '@/lib/auth';
import ReadingPrefs from '@/components/ReadingPrefs';
import NewsletterForm from '@/components/NewsletterForm';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const description = `${s.siteName} - ${s.tagline}. ${s.bio.slice(0, 155)}`;
  return {
    title: {
      default: `${s.siteName} | ${s.tagline}`,
      template: `%s | ${s.siteName}`,
    },
    description,
    keywords: [
      'sajak',
      'puisi',
      'puisi Indonesia',
      'kumpulan sajak',
      'sajak romantis',
      'puisi rindu',
      'baca puisi online',
      s.siteName,
    ],
    authors: [{ name: s.siteName }],
    openGraph: {
      title: `${s.siteName} | ${s.tagline}`,
      description,
      type: 'website',
      locale: 'id_ID',
      siteName: s.siteName,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, session] = await Promise.all([getSettings(), getSession()]);

  return (
    <html lang="id">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">{s.siteName}</Link>
          <nav>
            <ReadingPrefs />
            {session?.role === 'admin' ? (
              <>
                <span className="nav-user">{session.name}</span>
                <Link href="/admin">Dashboard</Link>
                <form method="post" action="/api/auth/logout">
                  <button className="nav-btn ghost" type="submit">Keluar</button>
                </form>
              </>
            ) : session ? (
              <>
                <span className="nav-user">{session.name}</span>
                <form method="post" action="/api/auth/logout">
                  <button className="nav-btn ghost" type="submit">Keluar</button>
                </form>
              </>
            ) : null}
          </nav>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">
          <NewsletterForm />
          <span>
            &copy; {new Date().getFullYear()} {s.siteName}. {s.tagline}.
          </span>
        </footer>
      </body>
    </html>
  );
}
