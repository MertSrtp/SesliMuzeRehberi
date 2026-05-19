import { useEffect, useRef, useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { X, Loader2, Upload, ImageIcon, Sparkles, Music } from 'lucide-react'
import { useExhibitStore, type NewExhibitData, type Exhibit } from '../../store/exhibitStore'
import { useMuseumStore } from '../../store/museumStore'
import { uploadFile } from '../../lib/storage'

interface Props {
    open: boolean
    onClose: () => void
    preselectedMuseumId?: string
    exhibitToEdit?: Exhibit | null
}

export default function AddExhibitDrawer({ open, onClose, preselectedMuseumId, exhibitToEdit }: Props) {
    const addExhibit = useExhibitStore((s) => s.addExhibit)
    const updateExhibit = useExhibitStore((s) => s.updateExhibit)
    const museums = useMuseumStore((s) => s.museums)
    const fetchMuseums = useMuseumStore((s) => s.fetchMuseums)
    const backdropRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [imageFile, setImageFile] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const [uploading, setUploading] = useState(false)

    // AI & TTS states
    const [aiGenerating, setAiGenerating] = useState(false)
    const [ttsGenerating, setTtsGenerating] = useState(false)
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

    const AI_URL = import.meta.env.VITE_AI_BACKEND_URL || 'http://localhost:3001'

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<NewExhibitData>({
        defaultValues: {
            museum_id: preselectedMuseumId || '',
            title: '',
            era: '',
            order_index: 1,
            image_url: '',
            description: '',
            long_text: '',
        },
    })

    const watchTitle = watch('title')
    const watchLongText = watch('long_text')

    useEffect(() => {
        if (exhibitToEdit) {
            setValue('museum_id', exhibitToEdit.museum_id)
            setValue('title', exhibitToEdit.title)
            setValue('era', exhibitToEdit.era || '')
            setValue('order_index', exhibitToEdit.order_index)
            setValue('image_url', exhibitToEdit.image_url || '')
            setValue('description', exhibitToEdit.description || '')
            setValue('long_text', exhibitToEdit.long_text || '')
            if (exhibitToEdit.image_url) {
                setImagePreview(exhibitToEdit.image_url)
            } else {
                setImagePreview(null)
            }
        } else {
            reset({
                museum_id: preselectedMuseumId || '',
                title: '',
                era: '',
                order_index: 1,
                image_url: '',
                description: '',
                long_text: '',
            })
            setImagePreview(null)
            setImageFile(null)
        }
    }, [exhibitToEdit, preselectedMuseumId, setValue, reset])

    useEffect(() => {
        if (museums.length === 0) fetchMuseums()
    }, [museums.length, fetchMuseums])

    const handleFileSelect = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) return
        setImageFile(file)
        const reader = new FileReader()
        reader.onload = (e) => setImagePreview(e.target?.result as string)
        reader.readAsDataURL(file)
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setDragOver(false)
        const file = e.dataTransfer.files[0]
        if (file) handleFileSelect(file)
    }, [handleFileSelect])

    const onSubmit = async (data: NewExhibitData) => {
        setUploading(true)
        try {
            let imageUrl = data.image_url || ''
            if (imageFile) {
                imageUrl = await uploadFile('images', 'exhibits', imageFile)
            }
            
            let result;
            if (exhibitToEdit) {
                result = await updateExhibit(exhibitToEdit.id, { ...data, image_url: imageUrl })
            } else {
                result = await addExhibit({ ...data, image_url: imageUrl })
            }
            
            if (result) {
                reset()
                setImageFile(null)
                setImagePreview(null)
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

    // ── AI Story Generation ─────────────────────────
    const handleAIGenerate = async () => {
        const title = watchTitle?.trim()
        if (!title) {
            setToast({ message: 'Lütfen önce eser adını girin.', type: 'error' })
            setTimeout(() => setToast(null), 3000)
            return
        }
        setAiGenerating(true)
        setToast(null)
        try {
            const res = await fetch(`${AI_URL}/api/ai/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, prompt_type: 'exhibit_story' }),
            })
            const data = await res.json()
            if (data.success && data.text) {
                setValue('long_text', data.text)
                setToast({ message: '✨ Hikaye başarıyla oluşturuldu!', type: 'success' })
            } else {
                setToast({ message: data.error || 'AI yanıt döndürmedi.', type: 'error' })
            }
        } catch {
            setToast({ message: 'AI backend\'ıne bağlanılamadı.', type: 'error' })
        } finally {
            setAiGenerating(false)
            setTimeout(() => setToast(null), 4000)
        }
    }

    // ── TTS Generation ──────────────────────────────
    const handleTTSGenerate = async () => {
        const text = watchLongText?.trim()
        const title = watchTitle?.trim()
        const exhibitId = exhibitToEdit?.id
        if (!text) {
            setToast({ message: 'Seslendirilecek metin boş. Lütfen önce hikaye yazın.', type: 'error' })
            setTimeout(() => setToast(null), 3000)
            return
        }
        if (!exhibitId) {
            setToast({ message: 'TTS için eserin önce kaydedilmesi gerekir.', type: 'error' })
            setTimeout(() => setToast(null), 3000)
            return
        }
        setTtsGenerating(true)
        setToast(null)
        try {
            const res = await fetch(`${AI_URL}/api/tts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, exhibit_id: exhibitId, title }),
            })
            const data = await res.json()
            if (data.data?.audio_url) {
                setToast({ message: `🎵 Ses başarıyla üretildi! (${data.data.file_size_kb} KB)`, type: 'success' })
            } else {
                setToast({ message: data.error || 'TTS hatası oluştu.', type: 'error' })
            }
        } catch {
            setToast({ message: 'TTS backend\'ıne bağlanılamadı.', type: 'error' })
        } finally {
            setTtsGenerating(false)
            setTimeout(() => setToast(null), 5000)
        }
    }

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
                className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-[var(--border-glass)] bg-[var(--canvas-elevated)] shadow-2xl shadow-black/40 transition-transform duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${open ? 'translate-x-0' : 'translate-x-full'}`}
            >
                {/* Header */}
                <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-6">
                    <div>
                        <h2 className="text-[15px] font-bold text-[var(--text-primary)]">{exhibitToEdit ? 'Eseri Düzenle' : 'Eser Ekle'}</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">{exhibitToEdit ? 'Eser bilgilerini güncelleyin' : 'Koleksiyona yeni bir eser ekleyin'}</p>
                    </div>
                    <button onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-white/[0.06] hover:text-[var(--text-primary)]">
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-y-auto">
                    <div className="flex-1 space-y-5 p-6">

                        {/* Museum Select */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Müze <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                            </label>
                            <select {...register('museum_id', { required: 'Müze seçimi zorunludur' })} className={inputCls + ' appearance-none'}>
                                <option value="">Müze seçin...</option>
                                {museums.map((m) => (
                                    <option key={m.id} value={m.id} className="bg-[#111] text-white">{m.name}</option>
                                ))}
                            </select>
                            {errors.museum_id && <p className="mt-1 text-[11px] text-red-400">{errors.museum_id.message}</p>}
                        </div>

                        {/* Title + Era row */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    Eser Adı <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                                </label>
                                <input {...register('title', { required: 'Eser adı zorunludur' })} placeholder="Örn: Mona Lisa" className={inputCls} />
                                {errors.title && <p className="mt-1 text-[11px] text-red-400">{errors.title.message}</p>}
                            </div>
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Dönemi</label>
                                <input {...register('era')} placeholder="Örn: Rönesans" className={inputCls} />
                            </div>
                        </div>

                        {/* Order Index */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Sıra No</label>
                            <input {...register('order_index', { valueAsNumber: true })} type="number" min={1} placeholder="1" className={inputCls} />
                        </div>

                        {/* ── Image Upload ────────────────── */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Eser Görseli
                            </label>
                            <input type="hidden" {...register('image_url')} />
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f) }}
                            />

                            {imagePreview ? (
                                <div className="group relative overflow-hidden rounded-xl border border-[var(--border-glass)]">
                                    <img src={imagePreview} alt="Önizleme" className="h-36 w-full object-cover" />
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                                        <button
                                            type="button"
                                            onClick={() => { setImageFile(null); setImagePreview(null); fileInputRef.current?.click() }}
                                            className="rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                                        >
                                            Değiştir
                                        </button>
                                    </div>
                                    <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 backdrop-blur-sm">
                                        <ImageIcon size={10} className="text-[var(--copper-light)]" />
                                        <span className="max-w-[160px] truncate text-[9px] text-white/80">{imageFile?.name}</span>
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
                                        <p className="text-[12px] font-medium text-[var(--text-primary)]">Tıklayın veya sürükleyip bırakın</p>
                                        <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">PNG, JPG, WebP — Maks. 5MB</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kısa Açıklama</label>
                            <textarea {...register('description')} placeholder="Kartta görünecek kısa tanıtım..." rows={3} className={inputCls + ' resize-none'} />
                        </div>

                        {/* TTS Content */}
                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    <span>Sesli Rehber Metni</span>
                                    <span className="rounded-md bg-[var(--copper)]/15 px-1.5 py-0.5 text-[9px] font-bold normal-case text-[var(--copper-light)]">TTS / RAG</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={handleAIGenerate}
                                    disabled={aiGenerating || !watchTitle?.trim()}
                                    className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-500/15 to-purple-500/10 px-3 py-1.5 text-[11px] font-semibold text-violet-300 transition-all hover:from-violet-500/25 hover:to-purple-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    {aiGenerating ? <><Loader2 size={12} className="animate-spin" /> Yazılıyor...</> : <><Sparkles size={12} /> AI ile Hikaye Yazdır</>}
                                </button>
                            </div>
                            <p className="mb-2 text-[10px] text-[var(--text-muted)]">Bu metin yapay zeka tarafından seslendirilir ve RAG sohbet motoruna beslenir.</p>
                            <textarea {...register('long_text')} placeholder="Eserin detaylı tarihçesi, sanatsal analizi, ilginç bilgiler..." rows={10} className={inputCls + ' resize-none leading-relaxed'} />

                            {/* TTS Button */}
                            <button
                                type="button"
                                onClick={handleTTSGenerate}
                                disabled={ttsGenerating || !watchLongText?.trim() || !exhibitToEdit?.id}
                                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-[12px] font-semibold text-emerald-400 transition-all hover:bg-emerald-500/15 hover:border-emerald-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                {ttsGenerating ? <><Loader2 size={14} className="animate-spin" /> Ses Üretiliyor...</> : <><Music size={14} /> Ses Dosyası Üret (TTS)</>}
                            </button>
                            {!exhibitToEdit?.id && (
                                <p className="mt-1.5 text-[10px] text-amber-400/80">ℹ️ TTS için eserin önce kaydedilmesi gerekir.</p>
                            )}
                        </div>

                        {/* Toast */}
                        {toast && (
                            <div className={`rounded-xl px-4 py-3 text-[12px] font-medium backdrop-blur-xl ${
                                toast.type === 'success' ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border border-red-500/20 bg-red-500/10 text-red-400'
                            }`}>
                                {toast.message}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="shrink-0 border-t border-[var(--border-subtle)] p-6">
                        <div className="flex gap-3">
                            <button type="button" onClick={() => { reset(); setImageFile(null); setImagePreview(null); onClose() }} className="flex-1 rounded-xl border border-[var(--border-glass)] px-4 py-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text-primary)]">
                                İptal
                            </button>
                            <button type="submit" disabled={isBusy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed">
                                {isBusy ? (<><Loader2 size={14} className="animate-spin" />{uploading ? 'Yükleniyor...' : 'Kaydediliyor...'}</>) : exhibitToEdit ? 'Değişiklikleri Kaydet' : 'Eseri Kaydet'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
