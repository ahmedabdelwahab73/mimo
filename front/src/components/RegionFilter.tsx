'use client';

import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, Loader2, MapPin, Search } from 'lucide-react';
import { useRegion } from '@/context/RegionContext';
import { REGIONS, REGION_COOKIE, regionName } from '@/utils/regions';

const ONE_YEAR = 60 * 60 * 24 * 365;

// Lenient Arabic matching: أ/إ/آ → ا, ة → ه, ى → ي, no tashkeel; case-insensitive.
const normalize = (s: string) =>
	s.toLowerCase()
		.replace(/[ً-ْ]/g, '')
		.replace(/[أإآ]/g, 'ا')
		.replace(/ة/g, 'ه')
		.replace(/ى/g, 'ي')
		.trim();

/**
 * Governorate filter shown above the packages: a searchable dropdown, pre-selected with
 * the governorate detected from the visitor's IP (Gharbia if unknown); no "all" option.
 * The choice is kept in a cookie so the server renders the same governorate next time.
 */
const RegionFilter = () => {
	const locale = useLocale();
	const isAr = locale === 'ar';
	const router = useRouter();
	const { code } = useRegion();
	const [isPending, startTransition] = useTransition();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [active, setActive] = useState(0);
	const rootRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const listId = useId();

	const options = useMemo(() => {
		const q = normalize(query);
		if (!q) return REGIONS;
		return REGIONS.filter((r) => normalize(r.nameAr).includes(q) || normalize(r.nameEn).includes(q));
	}, [query]);

	// Close on outside click
	useEffect(() => {
		if (!open) return;
		const onDown = (e: MouseEvent) => {
			if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('mousedown', onDown);
		return () => document.removeEventListener('mousedown', onDown);
	}, [open]);

	// On open: reset search, highlight the current governorate, focus the search box
	useEffect(() => {
		if (!open) return;
		setQuery('');
		setActive(Math.max(0, REGIONS.findIndex((r) => r.code === code)));
		requestAnimationFrame(() => inputRef.current?.focus());
	}, [open, code]);

	// Keep the highlighted option visible
	useEffect(() => {
		if (!open) return;
		listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
	}, [active, open]);

	const choose = (value: string) => {
		setOpen(false);
		if (value === code) return;
		document.cookie = `${REGION_COOKIE}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
		startTransition(() => router.refresh());
	};

	const onKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, options.length - 1)); }
		else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
		else if (e.key === 'Enter') { e.preventDefault(); if (options[active]) choose(options[active].code); }
		else if (e.key === 'Escape') { setOpen(false); }
	};

	return (
		<div className="flex items-center justify-center gap-3">
			<span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
				<MapPin size={16} className="text-[var(--Brown-color)]" aria-hidden />
				{isAr ? 'المحافظة' : 'Governorate'}
			</span>

			<div ref={rootRef} className="relative">
				<button
					type="button"
					onClick={() => setOpen((o) => !o)}
					disabled={isPending}
					aria-haspopup="listbox"
					aria-expanded={open}
					className="flex items-center justify-between gap-2 h-10 min-w-[180px] rounded-full border border-border
					bg-background px-4 text-sm font-medium text-foreground cursor-pointer transition-all duration-200
					hover:border-[var(--Brown-color)] hover:shadow-md focus:outline-none focus-visible:ring-2
					focus-visible:ring-[var(--Brown-color)] disabled:opacity-60"
				>
					<span className="truncate">{regionName(code, locale)}</span>
					{isPending
						? <Loader2 size={15} className="animate-spin opacity-70" aria-hidden />
						: <ChevronDown size={15} className={`opacity-70 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />}
				</button>

				{open && (
					<div
						className="absolute z-50 top-full mt-2 left-1/2 -translate-x-1/2 w-64 overflow-hidden
						rounded-2xl border border-border bg-background shadow-xl"
					>
						<div className="relative border-b border-border p-2">
							<Search size={15} className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-5 opacity-50" aria-hidden />
							<input
								ref={inputRef}
								value={query}
								onChange={(e) => { setQuery(e.target.value); setActive(0); }}
								onKeyDown={onKeyDown}
								placeholder={isAr ? 'ابحث عن محافظتك' : 'Search governorate'}
								role="combobox"
								aria-expanded
								aria-controls={listId}
								aria-activedescendant={options[active] ? `${listId}-${options[active].code}` : undefined}
								className="w-full h-9 rounded-full bg-[var(--background-card)] ps-9 pe-3 text-sm text-foreground
								placeholder:opacity-60 focus:outline-none focus:ring-1 focus:ring-[var(--Brown-color)]"
							/>
						</div>

						<ul ref={listRef} id={listId} role="listbox" className="max-h-56 overflow-y-auto overscroll-contain py-1 [scrollbar-width:thin] [scrollbar-color:var(--Brown-color)_transparent]">
							{options.length === 0 && (
								<li className="px-4 py-3 text-center text-sm opacity-60">{isAr ? 'لا توجد نتائج' : 'No results'}</li>
							)}
							{options.map((r, i) => {
								const selected = r.code === code;
								return (
									<li
										key={r.code}
										id={`${listId}-${r.code}`}
										data-index={i}
										role="option"
										aria-selected={selected}
										onMouseEnter={() => setActive(i)}
										onClick={() => choose(r.code)}
										className={`mx-1 flex items-center justify-between rounded-xl px-3 py-2 text-sm cursor-pointer
										${i === active ? 'bg-[var(--background-card)]' : ''}
										${selected ? 'font-semibold text-[var(--Brown-color)]' : 'text-foreground'}`}
									>
										{isAr ? r.nameAr : r.nameEn}
										{selected && <Check size={15} aria-hidden />}
									</li>
								);
							})}
						</ul>
					</div>
				)}
			</div>
		</div>
	);
};

export default RegionFilter;
