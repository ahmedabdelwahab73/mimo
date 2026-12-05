import { MetadataRoute } from 'next';
import { SITE_URL } from '@/utils/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Admin login and dashboard pages: nothing to index there.
      disallow: ['/ar/mimo', '/en/mimo', '/*/dash-'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
