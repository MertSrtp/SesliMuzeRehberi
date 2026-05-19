import { useEffect, useRef, useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { X, Loader2, Upload, ImageIcon } from 'lucide-react'
import { useMuseumStore, type NewMuseumData } from '../../store/museumStore'
import { uploadFile } from '../../lib/storage'

interface Props {
    open: boolean
    onClose: () => void
}

/* ── Slug helper ─────────────────────────────────── */
function toSlug(text: string): string {
    return text
        .toLowerCase()
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
        .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
}

export default function AddMuseumDrawer({ open, onClose }: Props) {
    const addMuseum = useMuseumStore((s) => s.addMuseum)
    const backdropRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [coverFile, setCoverFile] = useState<File | null>(null)
    const [coverPreview, setCoverPreview] = useState<string | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const [uploading, setUploading] = useState(false)

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<NewMuseumData>({
        defaultValues: { name: '', slug: '', description: '', city: '', address: '', cover_image_url: '' },
    })

    // Auto-slug from name
    const nameValue = watch('name')
    useEffect(() => {
        if (nameValue) {
            setValue('slug', toSlug(nameValue), { shouldValidate: true })
        }
    }, [nameValue, setValue])

    // Handle file selection
    const handleFileSelect = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) return
        setCoverFile(file)
        const reader = new FileReader()
        reader.onload = (e) => setCoverPreview(e.target?.result as string)
        reader.readAsDataURL(file)
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setDragOver(false)
        const file = e.dataTransfer.files[0]
        if (file) handleFileSelect(file)
    }, [handleFileSelect])

    const onSubmit = async (data: NewMuseumData) => {
        setUploading(true)
        try {
            let imageUrl = data.cover_image_url || ''
            if (coverFile) {
                imageUrl = await uploadFile('images', 'museums', coverFile)
            }
            const result = await addMuseum({ ...data, cover_image_url: imageUrl })
            if (result) {
                reset()
                setCoverFile(null)
                setCoverPreview(null)
                onClose()
            }
        } finally {
            setUploading(false)
        }
    }

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === backdropRef.current) onClose()
    }

    useEffect(() => {
        if (!open) return
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [open, onClose])

    const inputCls = 'w-full rounded-xl border border-[var(--border-glass)] bg-white/[0.03] px-4 py-2.5 text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors focus:border-[var(--copper)]/40 focus:ring-1 focus:ring-[var(--copper)]/20'

    const isBusy = isSubmitting || uploading

    return (
        <>
            {/* Backdrop */}
            <div
                ref={backdropRef}
                onClick={handleBackdropClick}
                className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            />

            {/* Drawer */}
            <div
                className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[var(--border-glass)] bg-[var(--canvas-elevated)] shadow-2xl shadow-black/40 transition-transform duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${open ? 'translate-x-0' : 'translate-x-full'}`}
            >
                {/* Header */}
                <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-6">
                    <div>
                        <h2 className="text-[15px] font-bold text-[var(--text-primary)]">Müze Ekle</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">Yeni bir müze kaydı oluşturun</p>
                    </div>
                    <button onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-white/[0.06] hover:text-[var(--text-primary)]">
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-y-auto">
                    <div className="flex-1 space-y-5 p-6">

                        {/* Name */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Müze Adı <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                            </label>
                            <input {...register('name', { required: 'Müze adı zorunludur' })} placeholder="Örn: Topkapı Sarayı" className={inputCls} />
                            {errors.name && <p className="mt-1 text-[11px] text-red-400">{errors.name.message}</p>}
                        </div>

                        {/* Slug */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Slug (URL) <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                            </label>
                            <input {...register('slug', { required: 'Slug zorunludur' })} placeholder="topkapi-sarayi" className={inputCls} />
                            {errors.slug && <p className="mt-1 text-[11px] text-red-400">{errors.slug.message}</p>}
                        </div>

                        {/* City + Address */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Şehir</label>
                                <input {...register('city')} placeholder="İstanbul" className={inputCls} />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Adres</label>
                                <input {...register('address')} placeholder="Cankurtaran, Fatih" className={inputCls} />
                            </div>
                        </div>

                        {/* ── Cover Image Upload ──────────── */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Kapak Görseli
                            </label>
                            <input type="hidden" {...register('cover_image_url')} />
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f) }}
                            />

                            {coverPreview ? (
                                <div className="group relative overflow-hidden rounded-xl border border-[var(--border-glass)]">
                                    <img src={coverPreview} alt="Önizleme" className="h-36 w-full object-cover" />
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                                        <button
                                            type="button"
                                            onClick={() => { setCoverFile(null); setCoverPreview(null); fileInputRef.current?.click() }}
                                            className="rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                                        >
                                            Değiştir
                                        </button>
                                    </div>
                                    <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 backdrop-blur-sm">
                                        <ImageIcon size={10} className="text-[var(--copper-light)]" />
                                        <span className="max-w-[160px] truncate text-[9px] text-white/80">{coverFile?.name}</span>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                                    onDragLeave={() => setDragOver(false)}
                                    onDrop={handleDrop}
                                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 transition-all ${dragOver
                                            ? 'border-[var(--copper)] bg-[var(--copper)]/5'
                                            : 'border-[var(--border-glass)] bg-white/[0.02] hover:border-[var(--copper)]/30 hover:bg-white/[0.04]'
                                        }`}
                                >
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--copper)]/10">
                                        <Upload size={18} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[12px] font-medium text-[var(--text-primary)]">
                                            Tıklayın veya sürükleyip bırakın
                                        </p>
                                        <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">PNG, JPG, WebP — Maks. 5MB</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Açıklama</label>
                            <textarea {...register('description')} placeholder="Müze açıklaması..." rows={4} className={inputCls + ' resize-none'} />
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="shrink-0 border-t border-[var(--border-subtle)] p-6">
                        <div className="flex gap-3">
                            <button type="button" onClick={() => { reset(); setCoverFile(null); setCoverPreview(null); onClose() }} className="flex-1 rounded-xl border border-[var(--border-glass)] px-4 py-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text-primary)]">
                                İptal
                            </button>
                            <button type="submit" disabled={isBusy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed">
                                {isBusy ? (<><Loader2 size={14} className="animate-spin" />{uploading ? 'Yükleniyor...' : 'Kaydediliyor...'}</>) : 'Müzeyi Kaydet'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
