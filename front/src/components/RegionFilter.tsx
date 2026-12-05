'use client';

import { useTransition } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ChevronDown, Loader2, MapPin } from 'lucide-react';
import { useRegion } from '@/context/RegionContext';
import { REGIONS, REGION_COOKIE } from '@/utils/regions';

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Governorate filter shown above the packages. Pre-selected with the governorate
 * detected from the visitor's IP (Gharbia if unknown); there is no "all" option.
 * The choice is kept in a cookie so the server renders the same governorate next time.
 */
const RegionFilter = () => {
	const locale = useLocale();
	const isAr = locale === 'ar';
	const router = useRouter();
	const { code } = useRegion();
	const [isPending, startTransition] = useTransition();

	const onChange = (value: string) => {
		document.cookie = `${REGION_COOKIE}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
		startTransition(() => router.refresh());
	};

	return (
		<div className="flex items-center justify-center gap-3">
			<label htmlFor="region-filter" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
				{isPending
					? <Loader2 size={16} className="animate-spin text-[#dca54a]" aria-hidden />
					: <MapPin size={16} className="text-[#dca54a]" aria-hidden />}
				{isAr ? 'المحافظة' : 'Governorate'}
			</label>
			<div className="relative">
				<select
					id="region-filter"
					value={code}
					onChange={(e) => onChange(e.target.value)}
					disabled={isPending}
					className="appearance-none h-10 min-w-[170px] rounded-full border border-border bg-background ps-4 pe-9
					text-sm font-medium text-foreground cursor-pointer transition-shadow
					hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#b0a090] disabled:opacity-60"
				>
					{REGIONS.map((r) => (
						<option key={r.code} value={r.code}>{isAr ? r.nameAr : r.nameEn}</option>
					))}
				</select>
				<ChevronDown size={14} className="pointer-events-none absolute top-1/2 -translate-y-1/2 end-3 opacity-70" aria-hidden />
			</div>
		</div>
	);
};

export default RegionFilter;
