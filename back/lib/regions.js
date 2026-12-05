/**
 * Egyptian governorates, keyed by their ISO 3166-2:EG subdivision code
 * (the same code Vercel sends in the `x-vercel-ip-country-region` header).
 */
const REGIONS = [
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

const REGION_CODES = new Set(REGIONS.map((r) => r.code));

/** Accepts "ALX", "alx" or "EG-ALX"; returns the canonical code or null. */
function normalizeRegion(value) {
	if (typeof value !== 'string') return null;
	const code = value.trim().toUpperCase().replace(/^EG-/, '');
	return REGION_CODES.has(code) ? code : null;
}

/** Parses a regions array (array or JSON string) into unique valid codes. Throws on invalid input. */
function parseRegions(input) {
	let list = input;
	if (typeof input === 'string') {
		try { list = JSON.parse(input); } catch { throw new Error('regions must be a JSON array'); }
	}
	if (!Array.isArray(list)) throw new Error('regions must be an array');
	const codes = list.map(normalizeRegion);
	if (codes.some((c) => c === null)) throw new Error('regions contains an unknown governorate code');
	return [...new Set(codes)];
}

/**
 * Parses per-governorate expenses (object or JSON string, e.g. {"GH": 150}) into
 * { CODE: amount } keeping only amounts > 0. Empty values count as 0. Throws on invalid input.
 */
function parseRegionExpenses(input) {
	let obj = input;
	if (typeof input === 'string') {
		if (input.trim() === '') return {};
		try { obj = JSON.parse(input); } catch { throw new Error('regionExpenses must be a JSON object'); }
	}
	if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('regionExpenses must be an object');
	const out = {};
	for (const [key, raw] of Object.entries(obj)) {
		const code = normalizeRegion(key);
		if (!code) throw new Error('regionExpenses contains an unknown governorate code');
		if (raw === null || raw === undefined || String(raw).trim() === '') continue;
		const n = Number(raw);
		if (!Number.isFinite(n) || n < 0) throw new Error('regionExpenses amounts must be numbers ≥ 0');
		if (n > 0) out[code] = n;
	}
	return out;
}

module.exports = { REGIONS, REGION_CODES, normalizeRegion, parseRegions, parseRegionExpenses };
