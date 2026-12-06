"use client"
import React, { useCallback, useEffect, useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination } from 'swiper/modules'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import HeadingTitle from './HeadingTitle'

import 'swiper/css'
import 'swiper/css/pagination'

interface TopRatedImage {
	_id: string;
	image: string;
}

type IProps = {
	title: string;
	images: TopRatedImage[];
	isAr: boolean;
}

/** "الأعلى تقييمًا": image-only carousel on the home page; clicking an image opens it full screen. */
const TopRated = ({ title, images, isAr }: IProps) => {
	const [isMounted, setIsMounted] = useState(false)
	const [openIndex, setOpenIndex] = useState<number | null>(null)

	useEffect(() => {
		setIsMounted(true)
	}, [])

	const close = useCallback(() => setOpenIndex(null), [])
	const step = useCallback((dir: 1 | -1) => {
		setOpenIndex((i) => (i === null ? i : (i + dir + images.length) % images.length))
	}, [images.length])

	// Lightbox keyboard: Esc closes, arrows move (respecting the reading direction)
	useEffect(() => {
		if (openIndex === null) return
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close()
			else if (e.key === 'ArrowRight') step(isAr ? -1 : 1)
			else if (e.key === 'ArrowLeft') step(isAr ? 1 : -1)
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [openIndex, close, step, isAr])

	if (!images || images.length === 0) return null

	return (
		<section className="py-16 max-ssmd:py-9 border-t border-border/50 space-y-10 top-rated-wrapper" dir={isAr ? 'rtl' : 'ltr'}>
			<HeadingTitle>
				{title}
				<span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-1 bg-gradient-primary rounded-full opacity-80"></span>
			</HeadingTitle>

			{!isMounted ? (
				<div className="flex gap-4 overflow-hidden pb-10">
					{images.slice(0, 4).map((img) => (
						<div key={img._id} className="flex-none w-[80%] sm:w-[48%] lg:w-[32%] xl:w-[24%] aspect-[4/5] rounded-[1.75rem] bg-foreground/10 animate-pulse" />
					))}
				</div>
			) : (
				<Swiper
					modules={[Autoplay, Pagination]}
					spaceBetween={16}
					slidesPerView={1.2}
					threshold={8}
					dir={isAr ? 'rtl' : 'ltr'}
					loop={images.length > 4}
					autoplay={{ delay: 3500, disableOnInteraction: false, pauseOnMouseEnter: true }}
					pagination={{ clickable: true, dynamicBullets: true }}
					breakpoints={{
						640: { slidesPerView: 2.2 },
						1024: { slidesPerView: 3 },
						1280: { slidesPerView: 4 }
					}}
					className="pb-12!"
				>
					{images.map((img, i) => (
						<SwiperSlide key={img._id} className="h-auto!">
							<button
								type="button"
								onClick={() => setOpenIndex(i)}
								aria-label={`${title} ${i + 1}`}
								className="cursor-pointer group relative block w-full aspect-[4/5] rounded-[1.75rem] overflow-hidden border border-border shadow-lg select-none"
							>
								<Image
									src={img.image}
									alt={`${title} ${i + 1}`}
									fill
									draggable={false}
									quality={80}
									sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 25vw"
									className="object-cover transition-transform duration-700 group-hover:scale-110"
								/>
								<div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
								<span className="absolute bottom-4 left-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-white/20 backdrop-blur-md border border-white/40 text-white flex items-center justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500">
									<Expand size={18} />
								</span>
							</button>
						</SwiperSlide>
					))}
				</Swiper>
			)}

			{/* Lightbox */}
			{openIndex !== null && (
				<div
					className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
					onClick={close}
					role="dialog"
					aria-modal="true"
				>
					<button
						type="button"
						onClick={close}
						aria-label={isAr ? 'إغلاق' : 'Close'}
						className="cursor-pointer absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
					>
						<X size={22} />
					</button>
					{images.length > 1 && (
						<>
							<button
								type="button"
								onClick={(e) => { e.stopPropagation(); step(-1) }}
								aria-label={isAr ? 'السابق' : 'Previous'}
								className="cursor-pointer absolute top-1/2 -translate-y-1/2 start-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
							>
								{isAr ? <ChevronRight size={24} /> : <ChevronLeft size={24} />}
							</button>
							<button
								type="button"
								onClick={(e) => { e.stopPropagation(); step(1) }}
								aria-label={isAr ? 'التالي' : 'Next'}
								className="cursor-pointer absolute top-1/2 -translate-y-1/2 end-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
							>
								{isAr ? <ChevronLeft size={24} /> : <ChevronRight size={24} />}
							</button>
						</>
					)}
					<div className="relative w-full max-w-5xl h-[85vh]" onClick={(e) => e.stopPropagation()}>
						<Image
							key={images[openIndex]._id}
							src={images[openIndex].image}
							alt={`${title} ${openIndex + 1}`}
							fill
							quality={85}
							sizes="100vw"
							className="object-contain animate-in fade-in zoom-in-95 duration-300"
						/>
					</div>
					<span className="absolute bottom-5 left-1/2 -translate-x-1/2 text-white/70 text-sm font-bold" dir="ltr">
						{openIndex + 1} / {images.length}
					</span>
				</div>
			)}
		</section>
	)
}

export default TopRated
