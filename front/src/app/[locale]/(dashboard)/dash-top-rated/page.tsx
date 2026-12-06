"use client"
import React, { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, Loader2, GripVertical, ImageIcon } from 'lucide-react'
import DashboardHeading from '../componanets/DashboardHeading'
import FeedbackModal from '../componanets/FeedbackModal'
import { apiFetch } from '@/app/[locale]/lib/api'
import { useConfirm } from '../componanets/ConfirmModalContext'
import { compressImage } from '@/utils/imageUtils'
import TopRatedModal, { TopRatedItem } from './TopRatedModal'

// Vercel rejects request bodies over ~4.5 MB, so very large files are shrunk in the browser first
// (the server then compresses every image to ≤ 750 KB anyway).
const CLIENT_COMPRESS_OVER = 4 * 1024 * 1024

const revalidateHome = async () => {
	try {
		const secret = 'mimo_secret_2026';
		await fetch(`/api/revalidate?tag=top-rated&secret=${secret}`);
	} catch (e) {
		console.error('Revalidation failed', e);
	}
}

const TopRatedManagement = () => {
	const { showConfirm } = useConfirm()
	const [items, setItems] = useState<TopRatedItem[]>([])
	const [loading, setLoading] = useState(true)
	const [modalOpen, setModalOpen] = useState(false)
	const [editingItem, setEditingItem] = useState<TopRatedItem | null>(null)
	const [deletingId, setDeletingId] = useState<string | null>(null)
	const [feedbackModal, setFeedbackModal] = useState({ isOpen: false, type: 'success' as 'success' | 'error', message: '' })

	// Drag & drop (same as the slider page): grab an image, drop it on another → the two swap places
	const [dragId, setDragId] = useState<string | null>(null)
	const [overId, setOverId] = useState<string | null>(null)
	const [savingOrder, setSavingOrder] = useState(false)

	const showError = (message: string) => setFeedbackModal({ isOpen: true, type: 'error', message })

	const fetchItems = async () => {
		try {
			setLoading(true)
			const res = await apiFetch('/dashboard/top-rated')
			if (!res.ok) throw new Error('فشلت عملية جلب البيانات')
			setItems(await res.json())
		} catch (error) {
			console.error('Error fetching top rated:', error)
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		fetchItems()
	}, [])

	const handleDragStart = (e: React.DragEvent<HTMLDivElement>, id: string) => {
		setDragId(id)
		e.dataTransfer.effectAllowed = 'move'
		e.dataTransfer.setData('text/plain', id)
	}

	const handleDragOver = (e: React.DragEvent<HTMLDivElement>, id: string) => {
		if (!dragId) return
		e.preventDefault()
		e.dataTransfer.dropEffect = 'move'
		const target = id === dragId ? null : id
		if (target !== overId) setOverId(target)
	}

	const handleDrop = async (e: React.DragEvent<HTMLDivElement>, targetId: string) => {
		if (!dragId) return
		e.preventDefault()
		const sourceId = dragId
		setDragId(null)
		setOverId(null)
		if (sourceId === targetId) return

		const before = items
		const from = before.findIndex((s) => s._id === sourceId)
		const to = before.findIndex((s) => s._id === targetId)
		if (from < 0 || to < 0) return
		const next = [...before]
		;[next[from], next[to]] = [next[to], next[from]]
		setItems(next)

		setSavingOrder(true)
		try {
			const res = await apiFetch('/dashboard/top-rated/reorder', {
				method: 'PUT',
				body: JSON.stringify({ ids: next.map((s) => s._id) })
			})
			if (!res.ok) {
				const errorData = await res.json().catch(() => ({}))
				throw new Error(errorData.message || 'فشل حفظ الترتيب')
			}
			setItems(await res.json())
			revalidateHome()
		} catch (error: any) {
			setItems(before)
			showError(error.message || 'حدث خطأ أثناء حفظ الترتيب')
		} finally {
			setSavingOrder(false)
		}
	}

	const handleDragEnd = () => {
		setDragId(null)
		setOverId(null)
	}

	const handleStatusToggle = async (id: string) => {
		try {
			const res = await apiFetch(`/dashboard/top-rated/${id}/active`, { method: 'PATCH' })
			if (!res.ok) {
				const errorData = await res.json().catch(() => ({}))
				throw new Error(errorData.message || 'فشلت العملية')
			}
			const updated = await res.json()
			setItems((prev) => prev.map((i) => (i._id === id ? updated : i)))
			revalidateHome()
		} catch (error: any) {
			showError(error.message || 'حدث خطأ أثناء تغيير الحالة')
		}
	}

	const handleDelete = (id: string) => {
		showConfirm({
			title: 'تأكيد الحذف',
			message: 'هل أنت متأكد من حذف هذه الصورة؟',
			confirmText: 'تاكيد',
			onConfirm: async () => {
				setDeletingId(id)
				try {
					const res = await apiFetch(`/dashboard/top-rated/${id}`, { method: 'DELETE' })
					if (!res.ok) {
						const errorData = await res.json().catch(() => ({}))
						throw new Error(errorData.message || 'فشلت العملية')
					}
					setItems((prev) => prev.filter((i) => i._id !== id))
					revalidateHome()
					setFeedbackModal({ isOpen: true, type: 'success', message: 'تم حذف الصورة بنجاح!' })
				} catch (error: any) {
					showError(error.message || 'حدث خطأ أثناء الحذف')
				} finally {
					setDeletingId(null)
				}
			}
		})
	}

	const openModal = (item: TopRatedItem | null = null) => {
		setEditingItem(item)
		setModalOpen(true)
	}

	const toUploadable = async (file: File): Promise<Blob> => {
		if (file.size <= CLIENT_COMPRESS_OVER) return file
		try {
			return await compressImage(file, 2560, 2560, 0.85)
		} catch {
			return file
		}
	}

	const handleSave = async (files: File[], active: number, onProgress: (done: number, total: number) => void) => {
		try {
			if (editingItem) {
				const body = new FormData()
				body.append('active', String(active))
				if (files[0]) body.append('image', await toUploadable(files[0]), files[0].name)
				const res = await apiFetch(`/dashboard/top-rated/${editingItem._id}`, { method: 'PUT', body, timeout: 60000 })
				if (!res.ok) {
					const errorData = await res.json().catch(() => ({}))
					throw new Error(errorData.message || 'فشلت العملية')
				}
			} else {
				// One request per image: keeps every request small and shows progress
				let done = 0
				const failed: string[] = []
				for (const file of files) {
					onProgress(done, files.length)
					const body = new FormData()
					body.append('active', String(active))
					body.append('image', await toUploadable(file), file.name)
					const res = await apiFetch('/dashboard/top-rated', { method: 'POST', body, timeout: 60000 }).catch(() => null)
					if (!res || !res.ok) failed.push(file.name)
					done++
				}
				onProgress(done, files.length)
				if (failed.length === files.length) throw new Error('فشل رفع الصور، حاول مرة أخرى')
				if (failed.length > 0) {
					await fetchItems()
					revalidateHome()
					setModalOpen(false)
					showError(`اترفع ${files.length - failed.length} من ${files.length}. فشل رفع: ${failed.join('، ')}`)
					return
				}
			}
			setModalOpen(false)
			await fetchItems()
			revalidateHome()
			setFeedbackModal({
				isOpen: true,
				type: 'success',
				message: editingItem ? 'تم تحديث الصورة بنجاح!' : files.length > 1 ? `تم إضافة ${files.length} صور بنجاح!` : 'تم إضافة الصورة بنجاح!'
			})
		} catch (error: any) {
			showError(error.message === 'TIMEOUT' ? 'انتهت مهلة الرفع، حاول مرة أخرى' : error.message || 'حدث خطأ أثناء الحفظ')
			throw error
		}
	}

	return (
		<div className="space-y-6">
			<DashboardHeading
				title="الأعلى تقييمًا"
				description="الصور اللي بتظهر في قسم الأعلى تقييمًا في الصفحة الرئيسية (قبل آراء العملاء)"
			>
				<button
					onClick={() => openModal()}
					className="cursor-pointer flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl hover:opacity-90 transition-all shadow-lg shadow-primary/20 font-bold"
				>
					<Plus size={20} />
					إضافة صور
				</button>
			</DashboardHeading>

			{loading ? (
				<div className="flex flex-col items-center justify-center py-32 gap-4">
					<Loader2 className="w-12 h-12 text-primary animate-spin opacity-50" />
					<p className="text-muted-foreground font-medium">جاري جلب البيانات من الخادم...</p>
				</div>
			) : (
				<div className="bg-card/40 backdrop-blur-xl border border-border rounded-3xl overflow-hidden shadow-xl w-full max-w-full">
					<div className="flex items-center justify-between gap-3 px-6 py-3 border-b border-border/60 text-xs font-bold text-muted-foreground">
						<span className="flex items-center gap-1.5">
							{items.length > 1 ? <><GripVertical size={14} /> اسحب الصورة وأفلتها على صورة تانية لتبديل مكانهم</> : <>عدد الصور: {items.length}</>}
						</span>
						{savingOrder
							? <span className="flex items-center gap-1.5 text-primary"><Loader2 size={14} className="animate-spin" /> جاري حفظ الترتيب…</span>
							: items.length > 0 && <span>{items.filter((i) => i.active === 1).length} ظاهرة من {items.length}</span>}
					</div>

					<div className="overflow-auto w-full max-h-[calc(100vh-220px)] p-6">
						{items.length > 0 ? (
							<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
								{items.map((item, index) => (
									<div
										key={item._id}
										onDragOver={(e) => handleDragOver(e, item._id)}
										onDrop={(e) => handleDrop(e, item._id)}
										className={`group rounded-2xl border bg-card overflow-hidden shadow-sm transition-all ${dragId === item._id
											? 'opacity-40 border-border'
											: overId === item._id
												? 'border-primary outline-2 outline-dashed outline-primary outline-offset-2'
												: 'border-border hover:shadow-lg'}`}
									>
										<div
											draggable={!savingOrder && items.length > 1}
											onDragStart={(e) => handleDragStart(e, item._id)}
											onDragEnd={handleDragEnd}
											title={items.length > 1 ? 'اسحب لتغيير الترتيب' : undefined}
											className={`relative aspect-square overflow-hidden select-none ${items.length > 1 ? (savingOrder ? 'cursor-wait' : 'cursor-grab active:cursor-grabbing') : ''}`}
										>
											<img
												src={item.image}
												alt=""
												draggable={false}
												loading="lazy"
												className={`w-full h-full object-cover pointer-events-none transition-transform duration-500 ${dragId ? '' : 'group-hover:scale-105'} ${item.active === 1 ? '' : 'grayscale opacity-60'}`}
											/>
											<span className="absolute top-2 right-2 min-w-7 h-7 px-2 rounded-full bg-black/60 text-white text-xs font-black flex items-center justify-center">
												{index + 1}
											</span>
											{items.length > 1 && (
												<div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
													<GripVertical className="text-white w-6 h-6" />
												</div>
											)}
										</div>

										<div className="flex items-center justify-between gap-2 p-3">
											<button
												onClick={() => handleStatusToggle(item._id)}
												className={`cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black transition-all border ${item.active === 1
													? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
													: 'bg-rose-500/10 text-rose-600 border-rose-500/20'}`}
											>
												<span className={`w-1.5 h-1.5 rounded-full ${item.active === 1 ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
												{item.active === 1 ? 'نـشـط' : 'مـعـطـل'}
											</button>
											<div className="flex items-center gap-1.5">
												<button
													onClick={() => openModal(item)}
													aria-label="تعديل"
													className="cursor-pointer w-8 h-8 flex items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 hover:bg-blue-600 hover:text-white transition-all"
												>
													<Edit2 size={14} />
												</button>
												<button
													onClick={() => handleDelete(item._id)}
													disabled={deletingId === item._id}
													aria-label="حذف"
													className={`cursor-pointer w-8 h-8 flex items-center justify-center rounded-xl transition-all ${deletingId === item._id
														? 'bg-muted text-muted-foreground cursor-not-allowed'
														: 'bg-rose-500/10 text-rose-600 hover:bg-rose-600 hover:text-white'}`}
												>
													{deletingId === item._id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
												</button>
											</div>
										</div>
									</div>
								))}
							</div>
						) : (
							<div className="py-20 flex flex-col items-center justify-center opacity-40 text-center">
								<ImageIcon size={48} className="mb-4 text-muted-foreground" />
								<p className="font-bold">لا توجد صور حالياً</p>
								<p className="text-xs">اضغط على "إضافة صور" للبدء — القسم مش هيظهر في الموقع غير لما يبقى فيه صور نشطة</p>
							</div>
						)}
					</div>
				</div>
			)}

			{modalOpen && (
				<TopRatedModal
					editingItem={editingItem}
					onClose={() => setModalOpen(false)}
					onSave={handleSave}
				/>
			)}

			<FeedbackModal
				isOpen={feedbackModal.isOpen}
				onClose={() => setFeedbackModal({ ...feedbackModal, isOpen: false })}
				type={feedbackModal.type}
				message={feedbackModal.message}
			/>
		</div>
	)
}

export default TopRatedManagement
