import { MetadataRoute } from 'next';
import { SITE_URL, packageSlug } from '@/utils/seo';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://mimo-back.vercel.app';
const locales = ['ar', 'en'] as const;

type Package = {
  _id: string;
  'name-ar': string;
  'name-en': string;
  updatedAt?: string;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Only indexable, canonical pages. The bare root ("/") is left out: it redirects to /ar.
  const staticRoutes = ['', '/about', '/more-packages', '/custom-package', '/terms', '/privacy'];

  const sitemapEntries: MetadataRoute.Sitemap = [];

  // 1️⃣ Static routes for each locale
  for (const locale of locales) {
    for (const route of staticRoutes) {
      sitemapEntries.push({
        url: `${SITE_URL}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: route === '' ? 'daily' : 'monthly',
        priority: route === '' ? 1.0 : 0.8,
        alternates: {
          languages: { ar: `${SITE_URL}/ar${route}`, en: `${SITE_URL}/en${route}` },
        },
      });
    }
  }

  // 2️⃣ Dynamic packages — every active package, regardless of governorate
  //    (no ?region → the API returns all), using the exact URLs the site links to.
  try {
    const res = await fetch(`${apiUrl}/api/home/packages`, {
      headers: { 'lang': 'ar' },
      next: { revalidate: 3600 }
    });

    if (res.ok) {
      const packages: Package[] = await res.json();
      for (const locale of locales) {
        for (const pkg of packages) {
          const name = locale === 'ar' ? pkg['name-ar'] : pkg['name-en'];
          sitemapEntries.push({
            url: `${SITE_URL}/${locale}/${encodeURI(packageSlug(name, pkg._id))}`,
            lastModified: pkg.updatedAt ? new Date(pkg.updatedAt) : new Date(),
            changeFrequency: 'weekly',
            priority: 0.6,
          });
        }
      }
    }
  } catch (error) {
    console.error('Failed to fetch packages for sitemap:', error);
  }

  return sitemapEntries;
}
