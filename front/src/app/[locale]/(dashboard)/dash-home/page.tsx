"use client"
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useLocale } from 'next-intl'
import {
	Package, Images, MessageSquare, Star, MapPin, Tag, Flame, Wallet, Globe2,
	Plus, ArrowUpLeft, Loader2, RefreshCw, Handshake, LayoutList,
} from 'lucide-react'
import DashboardHeading from '../componanets/DashboardHeading'
import { apiFetch } from '@/app/[locale]/lib/api'

interface Stats {
	packages: {
		total: number; active: number; mostseller: number; withOffer: number; withExpenses: number; nationwide: number;
		minPrice: number; maxPrice: number; avgPrice: number;
		byRegion: { code: string; nameAr: string; count: number }[];
	};
	sliders: { total: number; active: number };
	comments: {
		total: number; published: number; pending: number; avgRate: number;
		rates: number[];
		monthly: { key: string; count: number }[];
		recent: { _id: string; name: string; rate: number; publish: number; body: string; createdAt: string }[];
	};
	partners: number;
	customSections: number;
}

const BRAND = 'var(--Brown-color)'
const fmt = (n: number) => n.toLocaleString('ar-EG')

const Card = ({ title, icon, action, children, className = '' }: {
	title: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string
}) => (
	<section className={`bg-card/40 backdrop-blur-xl border border-border rounded-3xl p-5 shadow-sm ${className}`}>
		<header className="flex items-center justify-between gap-3 mb-4">
			<h2 className="flex items-center gap-2 text-sm font-black text-foreground">
				<span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--Brown-color)]/10 text-[var(--Brown-color)]">{icon}</span>
				{title}
			</h2>
			{action}
		</header>
		{children}
	</section>
)

const KpiTile = ({ label, value, sub, icon, href }: { label: string; value: string; sub: React.ReactNode; icon: React.ReactNode; href: string }) => (
	<Link
		href={href}
		className="group relative overflow-hidden bg-card/40 backdrop-blur-xl border border-border rounded-3xl p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:border-[var(--Brown-color)]/50"
	>
		<div className="absolute -top-10 -left-10 w-32 h-32 rounded-full bg-[var(--Brown-color)]/10 blur-2xl transition-opacity opacity-60 group-hover:opacity-100" aria-hidden />
		<div className="relative flex items-start justify-between gap-3">
			<div>
				<p className="text-xs font-bold text-muted-foreground">{label}</p>
				<p className="mt-2 text-3xl font-black text-foreground tabular-nums">{value}</p>
				<div className="mt-1 text-xs font-bold text-muted-foreground">{sub}</div>
			</div>
			<span className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[var(--Brown-color)] text-white shadow-md">{icon}</span>
		</div>
	</Link>
)

/** Column chart: comments per month, with a hover tooltip per column. */
const MonthlyColumns = ({ data, locale }: { data: { key: string; count: number }[]; locale: string }) => {
	const [hover, setHover] = useState<number | null>(null)
	const max = Math.max(1, ...data.map((d) => d.count))
	const monthName = (key: string) => {
		const [y, m] = key.split('-').map(Number)
		return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en', { month: 'short' }).format(new Date(y, m - 1, 1))
	}
	const ticks = [max, Math.round(max / 2), 0]
	return (
		<div className="flex gap-3 h-56" dir="ltr">
			<div className="flex flex-col justify-between pb-6 text-[10px] font-bold text-muted-foreground tabular-nums">
				{ticks.map((t, i) => <span key={i}>{fmt(t)}</span>)}
			</div>
			<div className="relative flex-1">
				<div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none" aria-hidden>
					{ticks.map((_, i) => <div key={i} className="border-t border-dashed border-border/70" />)}
				</div>
				<div className="absolute inset-x-0 top-0 bottom-0 flex items-end gap-3" role="list">
					{data.map((d, i) => {
						const h = (d.count / max) * 100
						return (
							<div
								key={d.key}
								role="listitem"
								aria-label={`${monthName(d.key)}: ${d.count}`}
								className="relative flex-1 h-full flex flex-col justify-end items-center cursor-default"
								onMouseEnter={() => setHover(i)}
								onMouseLeave={() => setHover(null)}
							>
								<div className="relative w-full flex-1 flex items-end justify-center pb-0">
									{hover === i && (
										<div className="absolute z-10 -translate-y-2 px-2.5 py-1.5 rounded-lg bg-foreground text-background text-[11px] font-bold whitespace-nowrap shadow-lg"
											style={{ bottom: `${h}%` }}>
											{monthName(d.key)} · {d.count} {locale === 'ar' ? 'تعليق' : 'comments'}
										</div>
									)}
									<div
										className="w-full max-w-10 rounded-t-md transition-all duration-500"
										style={{ height: `${Math.max(h, d.count ? 2 : 0)}%`, background: BRAND, opacity: hover === null || hover === i ? 1 : 0.45 }}
									/>
								</div>
								<span className="h-6 pt-1.5 text-[10px] font-bold text-muted-foreground">{monthName(d.key)}</span>
							</div>
						)
					})}
				</div>
			</div>
		</div>
	)
}

/** Horizontal bars with a value label at the end; hover highlights the row. */
const HBars = ({ rows, max, unit }: { rows: { key: string; label: React.ReactNode; value: number }[]; max: number; unit: string }) => (
	<ul className="space-y-2.5">
		{rows.map((r) => (
			<li key={r.key} className="group grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3" title={`${r.value} ${unit}`}>
				<span className="truncate text-xs font-bold text-foreground">{r.label}</span>
				<span className="h-2.5 rounded-full bg-[var(--Brown-color)]/10 overflow-hidden">
					<span
						className="block h-full rounded-full transition-all duration-700 group-hover:brightness-110"
						style={{ width: `${max ? (r.value / max) * 100 : 0}%`, background: BRAND }}
					/>
				</span>
				<span className="text-xs font-black text-foreground tabular-nums text-left">{fmt(r.value)}</span>
			</li>
		))}
	</ul>
)

const Stars = ({ n }: { n: number }) => (
	<span className="inline-flex gap-0.5" aria-label={`${n} / 5`}>
		{[1, 2, 3, 4, 5].map((i) => (
			<Star key={i} size={11} className={i <= n ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'} />
		))}
	</span>
)

const DashHome = () => {
	const locale = useLocale()
	const [stats, setStats] = useState<Stats | null>(null)
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(true)
	const [allRegions, setAllRegions] = useState(false)

	const load = async () => {
		setLoading(true)
		setError('')
		try {
			const res = await apiFetch('/dashboard/stats')
			if (!res.ok) throw new Error('تعذر جلب الإحصائيات')
			setStats(await res.json())
		} catch (e: any) {
			setError(e.message || 'تعذر جلب الإحصائيات')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => { load() }, [])

	const regionRows = useMemo(() => {
		if (!stats) return []
		const sorted = [...stats.packages.byRegion].sort((a, b) => b.count - a.count)
		return (allRegions ? sorted : sorted.slice(0, 8)).map((r) => ({ key: r.code, label: r.nameAr, value: r.count }))
	}, [stats, allRegions])

	if (loading && !stats) {
		return (
			<div className="flex flex-col items-center justify-center py-32 gap-4">
				<Loader2 className="w-12 h-12 text-[var(--Brown-color)] animate-spin opacity-60" />
				<p className="text-muted-foreground font-medium">جاري تجهيز الإحصائيات…</p>
			</div>
		)
	}

	if (error || !stats) {
		return (
			<div className="flex flex-col items-center justify-center py-32 gap-4 text-center">
				<p className="font-bold text-foreground">{error || 'تعذر جلب الإحصائيات'}</p>
				<button onClick={load} className="cursor-pointer flex items-center gap-2 rounded-2xl border border-border px-5 py-2.5 font-bold hover:border-[var(--Brown-color)]">
					<RefreshCw size={16} /> إعادة المحاولة
				</button>
			</div>
		)
	}

	const { packages: p, sliders: s, comments: c } = stats
	const activePct = p.total ? Math.round((p.active / p.total) * 100) : 0
	const coveredRegions = p.byRegion.filter((r) => r.count > 0).length
	const maxRate = Math.max(1, ...c.rates)

	return (
		// The site body never scrolls (global CSS), so the page scrolls inside its own box like the other dashboard pages
		<div className="space-y-6 pb-4 max-h-[calc(100vh-150px)] overflow-y-auto overscroll-contain -mx-2 px-2 [scrollbar-width:thin] [scrollbar-color:var(--Brown-color)_transparent]">
			<DashboardHeading title="نظرة عامة" description="ملخص سريع لمحتوى الموقع وتفاعل الزوار">
				<button
					onClick={load}
					disabled={loading}
					className="cursor-pointer flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-bold transition-colors hover:border-[var(--Brown-color)] disabled:opacity-60"
				>
					<RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> تحديث
				</button>
				<Link
					href="/dash-packages"
					className="flex items-center gap-2 rounded-2xl bg-[var(--Brown-color)] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[var(--Brown-color)]/20 transition-opacity hover:opacity-90"
				>
					<Plus size={18} /> باقة جديدة
				</Link>
			</DashboardHeading>

			{/* KPIs */}
			<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
				<KpiTile
					href="/dash-packages"
					label="الباقات النشطة"
					value={fmt(p.active)}
					icon={<Package size={20} />}
					sub={<>من أصل {fmt(p.total)} باقة · {fmt(activePct)}٪</>}
				/>
				<KpiTile
					href="/slider"
					label="صور السلايدر"
					value={fmt(s.active)}
					icon={<Images size={20} />}
					sub={<>نشطة من {fmt(s.total)}</>}
				/>
				<KpiTile
					href="/comments"
					label="تعليقات العملاء"
					value={fmt(c.total)}
					icon={<MessageSquare size={20} />}
					sub={c.pending > 0
						? <span className="inline-flex items-center gap-1.5 text-amber-600"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />{fmt(c.pending)} بانتظار المراجعة</span>
						: <>كلها منشورة</>}
				/>
				<KpiTile
					href="/comments"
					label="متوسط التقييم"
					value={c.avgRate ? c.avgRate.toLocaleString('ar-EG') : '—'}
					icon={<Star size={20} />}
					sub={<Stars n={Math.round(c.avgRate)} />}
				/>
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
				<Card title="التعليقات خلال آخر 6 شهور" icon={<MessageSquare size={16} />} className="xl:col-span-2">
					<MonthlyColumns data={c.monthly} locale={locale} />
				</Card>

				<Card title="توزيع التقييمات" icon={<Star size={16} />}>
					<HBars
						unit="تعليق"
						max={maxRate}
						rows={[5, 4, 3, 2, 1].map((n) => ({
							key: String(n),
							label: <span className="inline-flex items-center gap-1">{fmt(n)} <Star size={11} className="fill-amber-400 text-amber-400" /></span>,
							value: c.rates[n - 1] || 0,
						}))}
					/>
					<div className="mt-5 grid grid-cols-2 gap-3 text-center">
						<div className="rounded-2xl bg-emerald-500/10 py-3">
							<p className="text-lg font-black text-emerald-600 tabular-nums">{fmt(c.published)}</p>
							<p className="text-[11px] font-bold text-muted-foreground">منشور</p>
						</div>
						<div className="rounded-2xl bg-amber-500/10 py-3">
							<p className="text-lg font-black text-amber-600 tabular-nums">{fmt(c.pending)}</p>
							<p className="text-[11px] font-bold text-muted-foreground">بانتظار المراجعة</p>
						</div>
					</div>
				</Card>
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
				<Card
					title="الباقات المتاحة لكل محافظة"
					icon={<MapPin size={16} />}
					className="xl:col-span-2"
					action={
						<button onClick={() => setAllRegions((v) => !v)} className="cursor-pointer text-xs font-bold text-[var(--Brown-color)] hover:underline">
							{allRegions ? 'عرض أقل' : `عرض كل المحافظات (${fmt(p.byRegion.length)})`}
						</button>
					}
				>
					<p className="-mt-2 mb-4 text-xs font-bold text-muted-foreground">
						يوجد باقات في {fmt(coveredRegions)} من {fmt(p.byRegion.length)} محافظة · الباقات العامة تُحسب في كل المحافظات
					</p>
					<HBars rows={regionRows} max={Math.max(1, ...p.byRegion.map((r) => r.count))} unit="باقة" />
				</Card>

				<Card title="ملخص الباقات" icon={<LayoutList size={16} />}>
					<div className="rounded-2xl bg-[var(--Brown-color)]/10 p-4">
						<p className="text-xs font-bold text-muted-foreground">نطاق الأسعار بعد الخصم</p>
						<p className="mt-1 text-xl font-black text-foreground tabular-nums">
							{fmt(p.minPrice)} – {fmt(p.maxPrice)} <span className="text-xs font-bold text-muted-foreground">EGP</span>
						</p>
						<p className="mt-1 text-xs font-bold text-muted-foreground">المتوسط {fmt(p.avgPrice)} EGP</p>
					</div>

					<div className="mt-4">
						<div className="flex items-center justify-between text-xs font-bold text-muted-foreground mb-1.5">
							<span>نشطة {fmt(p.active)}</span>
							<span>معطلة {fmt(p.total - p.active)}</span>
						</div>
						<div className="flex h-2.5 gap-0.5 rounded-full overflow-hidden bg-muted" role="img" aria-label={`نشطة ${p.active} من ${p.total}`}>
							<span className="h-full rounded-full" style={{ width: `${activePct}%`, background: BRAND }} />
						</div>
					</div>

					<ul className="mt-4 divide-y divide-border/60 text-sm">
						{[
							{ icon: <Flame size={15} />, label: 'الأكثر طلباً', value: p.mostseller },
							{ icon: <Tag size={15} />, label: 'عليها خصم', value: p.withOffer },
							{ icon: <Wallet size={15} />, label: 'لها مصروفات محافظات', value: p.withExpenses },
							{ icon: <Globe2 size={15} />, label: 'متاحة في كل المحافظات', value: p.nationwide },
							{ icon: <LayoutList size={15} />, label: 'أقسام الباقات المفصلة', value: stats.customSections },
							{ icon: <Handshake size={15} />, label: 'الشركاء', value: stats.partners },
						].map((row) => (
							<li key={row.label} className="flex items-center justify-between py-2.5">
								<span className="flex items-center gap-2 font-bold text-muted-foreground">
									<span className="text-[var(--Brown-color)]">{row.icon}</span>{row.label}
								</span>
								<span className="font-black text-foreground tabular-nums">{fmt(row.value)}</span>
							</li>
						))}
					</ul>
				</Card>
			</div>

			<Card
				title="أحدث التعليقات"
				icon={<MessageSquare size={16} />}
				action={<Link href="/comments" className="flex items-center gap-1 text-xs font-bold text-[var(--Brown-color)] hover:underline">كل التعليقات <ArrowUpLeft size={14} /></Link>}
			>
				{c.recent.length === 0 ? (
					<p className="py-8 text-center text-sm font-bold text-muted-foreground">لا توجد تعليقات بعد</p>
				) : (
					<ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
						{c.recent.map((r) => (
							<li key={r._id} className="rounded-2xl border border-border/70 bg-background/50 p-4">
								<div className="flex items-center justify-between gap-2">
									<span className="flex items-center gap-2 min-w-0">
										<span className="w-8 h-8 shrink-0 rounded-full bg-[var(--Brown-color)]/15 text-[var(--Brown-color)] flex items-center justify-center text-sm font-black">
											{r.name?.trim()?.[0] || '؟'}
										</span>
										<span className="truncate text-sm font-black text-foreground">{r.name}</span>
									</span>
									<span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${r.publish === 1 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
										{r.publish === 1 ? 'منشور' : 'مراجعة'}
									</span>
								</div>
								<div className="mt-2 flex items-center justify-between">
									<Stars n={Math.round(r.rate || 0)} />
									<span className="text-[10px] font-bold text-muted-foreground">
										{new Date(r.createdAt).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
									</span>
								</div>
								{r.body && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{r.body}</p>}
							</li>
						))}
					</ul>
				)}
			</Card>
		</div>
	)
}

export default DashHome
