import type { MetadataRoute } from 'next';
import { getPublishedPoems } from '@/lib/store';

export const dynamic = 'force-dynamic';

function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseUrl();
  const poems = await getPublishedPoems();
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/puisi`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/arsip`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/tentang`, changeFrequency: 'yearly', priority: 0.3 },
    ...poems.map((p) => ({
      url: `${base}/puisi/${p.id}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
