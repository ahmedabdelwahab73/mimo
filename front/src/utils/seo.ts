import type { Metadata } from 'next';

export const SITE_URL = 'https://mimo-flame.vercel.app';

/**
 * Per-page canonical + hreflang alternates.
 * `path` is the locale-less path, e.g. '' for the home page or '/about'.
 */
export function pageAlternates(locale: string, path: string): Metadata['alternates'] {
	return {
		canonical: `${SITE_URL}/${locale}${path}`,
		languages: {
			ar: `${SITE_URL}/ar${path}`,
			en: `${SITE_URL}/en${path}`,
			'x-default': `${SITE_URL}/ar${path}`,
		},
	};
}

/** Same slug format the package cards link to (PackageCard.tsx), so sitemap URLs match real links. */
export function packageSlug(title: string, id: string): string {
	return `${title.toLowerCase().trim().replace(/\s+/g, '-')}-${id}`;
}
