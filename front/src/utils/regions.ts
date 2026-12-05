// Egyptian governorates keyed by ISO 3166-2:EG code — the same code Vercel sends in
// `x-vercel-ip-country-region`. Mirrors back/lib/regions.js (keep the two in sync).
export type Region = { code: string; nameAr: string; nameEn: string };

export const REGIONS: Region[] = [
	{ code: 'C', nameAr: 'القاهرة', nameEn: 'Cairo' },
	{ code: 'GZ', nameAr: 'الجيزة', nameEn: 'Giza' },
	{ code: 'ALX', nameAr: 'الإسكندرية', nameEn: 'Alexandria' },
	{ code: 'KB', nameAr: 'القليوبية', nameEn: 'Qalyubia' },
	{ code: 'DK', nameAr: 'الدقهلية', nameEn: 'Dakahlia' },
	{ code: 'SHR', nameAr: 'الشرقية', nameEn: 'Sharqia' },
	{ code: 'GH', nameAr: 'الغربية', nameEn: 'Gharbia' },
	{ code: 'MNF', nameAr: 'المنوفية', nameEn: 'Monufia' },
	{ code: 'BH', nameAr: 'البحيرة', nameEn: 'Beheira' },
	{ code: 'KFS', nameAr: 'كفر الشيخ', nameEn: 'Kafr El Sheikh' },
	{ code: 'DT', nameAr: 'دمياط', nameEn: 'Damietta' },
	{ code: 'PTS', nameAr: 'بورسعيد', nameEn: 'Port Said' },
	{ code: 'IS', nameAr: 'الإسماعيلية', nameEn: 'Ismailia' },
	{ code: 'SUZ', nameAr: 'السويس', nameEn: 'Suez' },
	{ code: 'FYM', nameAr: 'الفيوم', nameEn: 'Faiyum' },
	{ code: 'BNS', nameAr: 'بني سويف', nameEn: 'Beni Suef' },
	{ code: 'MN', nameAr: 'المنيا', nameEn: 'Minya' },
	{ code: 'AST', nameAr: 'أسيوط', nameEn: 'Asyut' },
	{ code: 'SHG', nameAr: 'سوهاج', nameEn: 'Sohag' },
	{ code: 'KN', nameAr: 'قنا', nameEn: 'Qena' },
	{ code: 'LX', nameAr: 'الأقصر', nameEn: 'Luxor' },
	{ code: 'ASN', nameAr: 'أسوان', nameEn: 'Aswan' },
	{ code: 'BA', nameAr: 'البحر الأحمر', nameEn: 'Red Sea' },
	{ code: 'WAD', nameAr: 'الوادي الجديد', nameEn: 'New Valley' },
	{ code: 'MT', nameAr: 'مطروح', nameEn: 'Matrouh' },
	{ code: 'SIN', nameAr: 'شمال سيناء', nameEn: 'North Sinai' },
	{ code: 'JS', nameAr: 'جنوب سيناء', nameEn: 'South Sinai' },
];

/** Cookie holding a governorate the visitor picked manually (overrides IP detection). */
export const REGION_COOKIE = 'region';

/** Used when the visitor's governorate can't be detected (outside Egypt, VPN, unknown IP). */
export const DEFAULT_REGION = 'GH'; // Gharbia (Tanta)

const CODES = new Set(REGIONS.map((r) => r.code));

/** Accepts "ALX", "alx" or "EG-ALX"; returns the canonical code or null. */
export function normalizeRegion(value: string | null | undefined): string | null {
	if (!value) return null;
	const code = value.trim().toUpperCase().replace(/^EG-/, '');
	return CODES.has(code) ? code : null;
}

export function regionName(code: string | null | undefined, locale: string): string | null {
	const r = REGIONS.find((x) => x.code === code);
	return r ? (locale === 'ar' ? r.nameAr : r.nameEn) : null;
}
