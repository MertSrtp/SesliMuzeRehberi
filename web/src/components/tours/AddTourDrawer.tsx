import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { X, Loader2 } from 'lucide-react'
import { useTourStore, type NewTourData, type Tour } from '../../store/tourStore'
import { useMuseumStore } from '../../store/museumStore'

interface Props {
    open: boolean
    onClose: () => void
    preselectedMuseumId?: string
    tourToEdit?: Tour | null
}

export default function AddTourDrawer({ open, onClose, preselectedMuseumId, tourToEdit }: Props) {
    const addTour = useTourStore((s) => s.addTour)
    const updateTour = useTourStore((s) => s.updateTour)
    const museums = useMuseumStore((s) => s.museums)
    const fetchMuseums = useMuseumStore((s) => s.fetchMuseums)
    const backdropRef = useRef<HTMLDivElement>(null)

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<NewTourData>({
        defaultValues: {
            museum_id: preselectedMuseumId || '',
            name: '',
            description: '',
            estimated_minutes: 30,
            is_default: false,
        },
    })

    useEffect(() => {
        if (tourToEdit) {
            setValue('museum_id', tourToEdit.museum_id)
            setValue('name', tourToEdit.name)
            setValue('description', tourToEdit.description || '')
            setValue('estimated_minutes', tourToEdit.estimated_minutes || 30)
            setValue('is_default', tourToEdit.is_default)
        } else {
            reset({
                museum_id: preselectedMuseumId || '',
                name: '',
                description: '',
                estimated_minutes: 30,
                is_default: false,
            })
        }
    }, [tourToEdit, preselectedMuseumId, setValue, reset])

    useEffect(() => {
        if (museums.length === 0) fetchMuseums()
    }, [museums.length, fetchMuseums])

    const onSubmit = async (data: NewTourData) => {
        let result;
        if (tourToEdit) {
            result = await updateTour(tourToEdit.id, data)
        } else {
            result = await addTour(data)
        }

        if (result) {
            reset()
            onClose()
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
                        <h2 className="text-[15px] font-bold text-[var(--text-primary)]">{tourToEdit ? 'Turu Düzenle' : 'Tur Ekle'}</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">{tourToEdit ? 'Tur bilgilerini güncelleyin' : 'Müzenize yeni bir gezi rotası ekleyin'}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-white/[0.06] hover:text-[var(--text-primary)]"
                    >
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
                            <select
                                {...register('museum_id', { required: 'Müze seçimi zorunludur' })}
                                className={inputCls + ' appearance-none'}
                            >
                                <option value="">Müze seçin...</option>
                                {museums.map((m) => (
                                    <option key={m.id} value={m.id} className="bg-[#111] text-white">
                                        {m.name}
                                    </option>
                                ))}
                            </select>
                            {errors.museum_id && <p className="mt-1 text-[11px] text-red-400">{errors.museum_id.message}</p>}
                        </div>

                        {/* Tour Name */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Tur Adı <span className="ml-0.5 text-[var(--copper-light)]">*</span>
                            </label>
                            <input
                                {...register('name', { required: 'Tur adı zorunludur' })}
                                placeholder="Örn: Hızlı Keşif Turu"
                                className={inputCls}
                            />
                            {errors.name && <p className="mt-1 text-[11px] text-red-400">{errors.name.message}</p>}
                        </div>

                        {/* Description */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Açıklama
                            </label>
                            <textarea
                                {...register('description')}
                                placeholder="Bu tur hakkında kısa bir açıklama..."
                                rows={4}
                                className={inputCls + ' resize-none'}
                            />
                        </div>

                        {/* Estimated Minutes */}
                        <div>
                            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Tahmini Süre (Dakika)
                            </label>
                            <input
                                {...register('estimated_minutes', { valueAsNumber: true })}
                                type="number"
                                min={1}
                                placeholder="30"
                                className={inputCls}
                            />
                        </div>

                        {/* Is Default Toggle */}
                        <div className="flex items-center gap-3 rounded-xl border border-[var(--border-glass)] bg-white/[0.02] p-4">
                            <input
                                {...register('is_default')}
                                type="checkbox"
                                id="is_default"
                                className="h-4 w-4 rounded border-[var(--border-glass)] bg-white/[0.04] accent-[var(--copper)]"
                            />
                            <label htmlFor="is_default" className="cursor-pointer">
                                <p className="text-[13px] font-medium text-[var(--text-primary)]">Varsayılan Tur</p>
                                <p className="text-[11px] text-[var(--text-muted)]">Ziyaretçiler için önerilen ana rota olarak işaretle</p>
                            </label>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="shrink-0 border-t border-[var(--border-subtle)] p-6">
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => { reset(); onClose() }}
                                className="flex-1 rounded-xl border border-[var(--border-glass)] px-4 py-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text-primary)]"
                            >
                                İptal
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={14} className="animate-spin" />
                                        Kaydediliyor...
                                    </>
                                ) : (
                                    tourToEdit ? 'Değişiklikleri Kaydet' : 'Turu Kaydet'
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
