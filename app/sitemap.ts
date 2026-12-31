import type { MetadataRoute } from 'next';
import { directory, examplePath } from '@/lib/examples/directory';
import { publicPaths, siteOrigin } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [...publicPaths, ...directory.map(examplePath)].map((path) => ({
    url: new URL(path, siteOrigin).href,
  }));
}
