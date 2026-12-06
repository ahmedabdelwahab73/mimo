import { Edit2, ImageIcon, Plus, Save, X, Upload } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import StatusToggle from '../componanets/StatusToggle';
import ProgressBar from '../componanets/ProgressBar';

export interface TopRatedItem {
	_id: string;
	image: string;
	sort: number;
	active: number;
}

type IProps = {
	editingItem: TopRatedItem | null
	onClose: () => void
	/** Uploads the new files one by one (add) or saves the edit; reports progress via onProgress */
	onSave: (files: File[], active: number, onProgress: (done: number, total: number) => void) => Promise<void>
}

const ACCEPT = 'image/jpeg,image/png,image/webp'

const TopRatedModal = ({ editingItem, onClose, onSave }: IProps) => {
	const fileInputRef = useRef<HTMLInputElement>(null)
	const [files, setFiles] = useState<File[]>([])
	const [previews, setPreviews] = useState<string[]>([])
	const [active, setActive] = useState(editingItem ? editingItem.active : 1)
	const [error, setError] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [progress, setProgress] = useState<{ done: number, total: number } | null>(null)

	// Object URLs for the chosen files (revoked when they change / on close)
	useEffect(() => {
		const urls = files.map((f) => URL.createObjectURL(f))
		setPreviews(urls)
		return () => urls.forEach((u) => URL.revokeObjectURL(u))
	}, [files])

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const picked = Array.from(e.target.files || []).filter((f) => ACCEPT.split(',').includes(f.type))
		e.target.value = ''
		if (picked.length === 0) return
		setError('')
		setFiles(editingItem ? picked.slice(0, 1) : [...files, ...picked])
	}

	const removeFile = (index: number) => setFiles(files.filter((_, i) => i !== index))

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!editingItem && files.length === 0) {
			setError('اختر صورة واحدة على الأقل')
			return
		}
		setError('')
		setIsSubmitting(true)
		try {
			await onSave(files, active, (done, total) => setProgress({ done, total }))
		} catch {
			// the page shows the error message
		} finally {
			setIsSubmitting(false)
			setProgress(null)
		}
	}

	const currentImage = editingItem && files.length === 0 ? editingItem.image : null

	return (
		<div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
			<div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300" />
			<div className="relative bg-[#ffffff] border border-border w-full max-w-xl max-h-[92vh] flex flex-col rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-300">
				<div className="p-8 border-b border-border/50 flex items-center justify-between shrink-0">
					<div className="flex items-center gap-4">
						<div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
							{editingItem ? <Edit2 size={24} /> : <Plus size={24} />}
						</div>
						<div>
							<h3 className="text-xl font-black">{editingItem ? 'تعديل الصورة' : 'إضافة صور'}</h3>
							<p className="text-xs text-muted-foreground font-medium">
								{editingItem ? 'غيّر الصورة أو حالة ظهورها' : 'تقدر تختار أكتر من صورة مرة واحدة'}
							</p>
						</div>
					</div>
					<button
						type="button"
						onClick={onClose}
						disabled={isSubmitting}
						className="cursor-pointer p-3 hover:bg-red-100 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-200/40 rounded-2xl transition-all max-h-[44px] disabled:opacity-40"
					>
						<X size={20} />
					</button>
				</div>

				<form onSubmit={handleSubmit} className="p-8 space-y-5 text-right overflow-y-auto">
					<div className="space-y-2">
						<label className="text-xs font-black text-muted-foreground/80 mr-1 uppercase tracking-wider">
							{editingItem ? 'الصورة' : 'الصور'}
						</label>

						{/* Edit: one big preview (current or replacement) */}
						{editingItem ? (
							<div onClick={() => !isSubmitting && fileInputRef.current?.click()} className="relative group cursor-pointer">
								<div className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-blue-500/50 hover:border-blue-500 transition-all overflow-hidden bg-background/50">
									<img src={currentImage || previews[0]} alt="" className="w-full h-full object-cover" />
									<div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1 items-center justify-center text-white">
										<Upload className="w-8 h-8" />
										<span className="text-xs font-bold">اضغط لتغيير الصورة</span>
									</div>
								</div>
							</div>
						) : (
							<>
								{previews.length > 0 && (
									<div className="grid grid-cols-3 gap-3">
										{previews.map((src, i) => (
											<div key={src} className="relative aspect-square rounded-xl overflow-hidden border border-border group">
												<img src={src} alt="" className="w-full h-full object-cover" />
												{!isSubmitting && (
													<button
														type="button"
														onClick={() => removeFile(i)}
														aria-label="إزالة الصورة"
														className="cursor-pointer absolute top-1.5 left-1.5 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
													>
														<X size={14} />
													</button>
												)}
											</div>
										))}
									</div>
								)}
								<button
									type="button"
									disabled={isSubmitting}
									onClick={() => fileInputRef.current?.click()}
									className={`cursor-pointer w-full ${previews.length ? 'py-4' : 'aspect-video'} rounded-2xl border-2 border-dashed ${error ? 'border-red-500 bg-red-50' : 'border-blue-500/20 hover:border-blue-500'} transition-all flex flex-col items-center justify-center gap-2 bg-background/50 text-muted-foreground hover:text-primary disabled:opacity-50`}
								>
									<ImageIcon size={previews.length ? 24 : 40} strokeWidth={1.5} />
									<span className="text-xs font-bold">{previews.length ? 'إضافة صور أخرى' : 'اضغط لاختيار الصور'}</span>
								</button>
							</>
						)}
						<input
							type="file"
							ref={fileInputRef}
							onChange={handleFileChange}
							accept={ACCEPT}
							multiple={!editingItem}
							className="hidden"
						/>
						{error && <p className="text-xs text-red-500 font-bold mt-1">{error}</p>}
						<p className="text-[11px] text-muted-foreground">JPG / PNG / WEBP — الصور الكبيرة بتتضغط تلقائيًا لحد 750KB.</p>
					</div>

					<ProgressBar isUploading={isSubmitting} />
					{progress && progress.total > 1 && (
						<p className="text-xs text-primary font-bold text-center">جاري رفع {progress.done + 1 > progress.total ? progress.total : progress.done + 1} من {progress.total}…</p>
					)}

					<StatusToggle
						active={active}
						onChange={(checked) => setActive(checked ? 1 : 0)}
						label="حالة الظهور"
						description="هتظهر في قسم الأعلى تقييمًا في الصفحة الرئيسية لو مفعّلة"
					/>

					<div className="pt-6 flex items-center gap-4">
						<button
							type="submit"
							disabled={isSubmitting}
							className="cursor-pointer flex-1 flex items-center justify-center gap-3 bg-primary text-white py-4 rounded-2xl hover:opacity-95 active:scale-95 transition-all font-black shadow-xl shadow-primary/30 disabled:opacity-50"
						>
							<Save size={20} />
							{isSubmitting ? 'جاري الحفظ...' : editingItem ? 'حفظ التعديلات' : files.length > 1 ? `إضافة ${files.length} صور` : 'إضافة'}
						</button>
						<button
							type="button"
							onClick={onClose}
							disabled={isSubmitting}
							className="cursor-pointer px-15 flex items-center justify-center gap-3 bg-red-500 text-white py-4 rounded-2xl hover:opacity-95 active:scale-95 transition-all font-black shadow-xl shadow-primary/30 disabled:opacity-50"
						>
							إلغاء
						</button>
					</div>
				</form>
			</div>
		</div>
	)
}

export default TopRatedModal
