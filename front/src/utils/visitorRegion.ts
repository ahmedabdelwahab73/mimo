import { cookies, headers } from 'next/headers';
import { DEFAULT_REGION, REGION_COOKIE, normalizeRegion } from './regions';

export type VisitorRegion = {
	/** Governorate code used for filtering — always a real governorate. */
	code: string;
	/** Where it came from: visitor's pick, IP geolocation, local dev override, or the default. */
	source: 'cookie' | 'ip' | 'dev' | 'default';
};

/**
 * Server-only. Resolves the visitor's governorate, in order:
 *   1. the `region` cookie (visitor picked a governorate in the packages filter)
 *   2. Vercel's IP geolocation headers — only when the country is Egypt
 *   3. DEV_REGION env var (local development; Vercel headers don't exist locally)
 *   4. DEFAULT_REGION (Gharbia — Tanta) — there is no "all governorates" view
 */
export async function getVisitorRegion(): Promise<VisitorRegion> {
	const cookieCode = normalizeRegion((await cookies()).get(REGION_COOKIE)?.value);
	if (cookieCode) return { code: cookieCode, source: 'cookie' };

	const h = await headers();
	if (h.get('x-vercel-ip-country') === 'EG') {
		const ipCode = normalizeRegion(h.get('x-vercel-ip-country-region'));
		if (ipCode) return { code: ipCode, source: 'ip' };
	}

	const devCode = process.env.NODE_ENV !== 'production' ? normalizeRegion(process.env.DEV_REGION) : null;
	if (devCode) return { code: devCode, source: 'dev' };

	return { code: DEFAULT_REGION, source: 'default' };
}
