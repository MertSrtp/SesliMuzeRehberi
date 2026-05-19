import { useEffect, useRef, useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { X, Loader2, Upload, Music } from 'lucide-react'
import { useAudioStore, type NewAudioData } from '../../store/audioStore'
import { uploadFile } from '../../lib/storage'

interface Props {
    open: boolean
    onClose: () => void
    exhibitId: string
}

const LANGUAGES = [
    { value: 'tr', label: 'Türkçe' },
    { value: 'en', label: 'English' },
    { value: 'de', label: 'Deutsch' },
    { value: 'fr', label: 'Français' },
    { value: 'es', label: 'Español' },
    { value: 'ar', label: 'العربية' },
    { value: 'ja', label: '日本語' },
]

export default function AddAudioDrawer({ open, onClose, exhibitId }: Props) {
    const addAudioFile = useAudioStore((s) => s.addAudioFile)
    const backdropRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [audioFile, setAudioFile] = useState<File | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const [uploading, setUploading] = useState(false)

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<NewAudioData>({
        defaultValues: {
            exhibit_id: exhibitId,
            language: 'tr',
            title: '',
            audio_url: '',
            duration_seconds: undefined,
        },
    })

    useEffect(() => {
        reset({ exhibit_id: exhibitId, language: 'tr', title: '', audio_url: '', duration_seconds: undefined })
        setAudioFile(null)
    }, [exhibitId, reset])

    const handleFileSelect = useCallback((file: File) => {
        if (!file.type.startsWith('audio/')) return
        setAudioFile(file)

        // Try to auto-detect duration
        const audio = new Audio()
        audio.src = URL.createObjectURL(file)
        audio.addEventListener('loadedmetadata', () => {
            if (audio.duration && isFinite(audio.duration)) {
                // We can't use setValue from react-hook-form here easily,
                // so we'll handle it in onSubmit
            }
            URL.revokeObjectURL(audio.src)
        })
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setDragOver(false)
        const file = e.dataTransfer.files[0]
        if (file) handleFileSelect(file)
    }, [handleFileSelect])

    const onSubmit = async (data: NewAudioData) => {
        if (!audioFile) return
        setUploading(true)
        try {
            const audioUrl = await uploadFile('audio', '', audioFile)
            const result = await addAudioFile({ ...data, exhibit_id: exhibitId, audio_url: audioUrl })
            if (result) {
                reset()
                setAudioFile(null)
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

    // Format file size
    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    return (
        <>
            <div
                ref={backdropRef}
                onClick={handleBackdropClick}
                className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            />

            <div
                className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[var(--border-glass)] bg-[var(--canvas-elevated)] shadow-2xl shadow-black/40 transition-transform duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${open ? 'translate-x-0' : 'translate-x-full'}`}
            >
                {/* Header */}
                <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-6">
                    <div>
                        <h2 className="text-[15px] font-bold text-[var(--text-primary)]">Ses Dosyası Ekle</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">Esere yeni bir dil seslendirmesi ekleyin</p>
                    </div>
                    <button onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-white/[0.06] hover:text-[var(--text-primary)]">
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-y-auto">
                    <div className="flex-1 space-y-5 p-6">

                        {/* Language */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Dil <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                            </label>
                            <select {...register('language', { required: 'Dil seçimi zorunludur' })} className={inputCls + ' appearance-none'}>
                                {LANGUAGES.map((l) => (
                                    <option key={l.value} value={l.value} className="bg-[#111] text-white">{l.label}</option>
                                ))}
                            </select>
                            {errors.language && <p className="mt-1 text-[11px] text-red-400">{errors.language.message}</p>}
                        </div>

                        {/* Title */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Ses Başlığı</label>
                            <input {...register('title')} placeholder="Kilit ekranında görünecek başlık" className={inputCls} />
                        </div>

                        {/* ── Audio File Upload ──────────── */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Ses Dosyası <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                            </label>
                            <input type="hidden" {...register('audio_url')} />
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="audio/*"
                                className="hidden"
                                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f) }}
                            />

                            {audioFile ? (
                                <div className="flex items-center gap-3 rounded-xl border border-[var(--copper)]/20 bg-[var(--copper)]/5 p-4">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--copper)]/15">
                                        <Music size={18} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[12px] font-semibold text-[var(--text-primary)]">{audioFile.name}</p>
                                        <p className="text-[10px] text-[var(--text-muted)]">{formatSize(audioFile.size)}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setAudioFile(null); fileInputRef.current?.click() }}
                                        className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)] transition-colors hover:bg-white/[0.1] hover:text-[var(--text-primary)]"
                                    >
                                        Değiştir
                                    </button>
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
                                        <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">MP3, WAV, M4A — Maks. 50MB</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Duration */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Süre (Saniye)</label>
                            <input {...register('duration_seconds', { valueAsNumber: true })} type="number" min={1} placeholder="120" className={inputCls} />
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="shrink-0 border-t border-[var(--border-subtle)] p-6">
                        <div className="flex gap-3">
                            <button type="button" onClick={() => { reset(); setAudioFile(null); onClose() }} className="flex-1 rounded-xl border border-[var(--border-glass)] px-4 py-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text-primary)]">
                                İptal
                            </button>
                            <button type="submit" disabled={isBusy || !audioFile} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed">
                                {isBusy ? (<><Loader2 size={14} className="animate-spin" />{uploading ? 'Yükleniyor...' : 'Kaydediliyor...'}</>) : 'Sesi Kaydet'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
