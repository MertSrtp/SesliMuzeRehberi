import { useEffect, useState } from 'react'
import {
    Plus,
    Route as RouteIcon,
    Loader2,
    Filter,
    Clock,
    Star,
} from 'lucide-react'
import { useTourStore } from '../store/tourStore'
import { useMuseumStore } from '../store/museumStore'
import AddTourDrawer from '../components/tours/AddTourDrawer'

export default function ToursPage() {
    const { tours, isLoading, error, fetchTours } = useTourStore()
    const { museums, fetchMuseums } = useMuseumStore()
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [selectedMuseumId, setSelectedMuseumId] = useState<string>('')

    useEffect(() => {
        if (museums.length === 0) fetchMuseums()
    }, [museums.length, fetchMuseums])

    useEffect(() => {
        fetchTours(selectedMuseumId || undefined)
    }, [selectedMuseumId, fetchTours])

    return (
        <div>
            {/* ── Header ─────────────────────────────── */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Turlar</h1>
                    <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-[var(--text-secondary)]">
                        Gezi rotalarını yönetin, sesli rehber sıralamasını düzenleyin.
                    </p>
                </div>
                <button
                    onClick={() => setDrawerOpen(true)}
                    className="flex shrink-0 items-center gap-2 self-start rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:shadow-xl hover:shadow-[var(--copper-glow)] hover:brightness-110 active:scale-[0.98]"
                >
                    <Plus size={16} strokeWidth={2} />
                    Tur Ekle
                </button>
            </div>

            {/* ── Filter Bar ─────────────────────────── */}
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] px-5 py-3 backdrop-blur-xl">
                <Filter size={15} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
                <select
                    value={selectedMuseumId}
                    onChange={(e) => setSelectedMuseumId(e.target.value)}
                    className="flex-1 appearance-none bg-transparent text-[13px] text-[var(--text-primary)] outline-none placeholder-[var(--text-muted)]"
                >
                    <option value="" className="bg-[#111] text-white">Tüm Müzeler</option>
                    {museums.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#111] text-white">
                            {m.name}
                        </option>
                    ))}
                </select>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {tours.length} tur
                </span>
            </div>

            {/* ── Error ──────────────────────────────── */}
            {error && (
                <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-[13px] text-red-400">
                    {error}
                </div>
            )}

            {/* ── Loading ────────────────────────────── */}
            {isLoading && (
                <div className="flex items-center justify-center py-32">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 size={28} strokeWidth={1.5} className="animate-spin text-[var(--copper-light)]" />
                        <p className="text-[13px] text-[var(--text-muted)]">Turlar yükleniyor...</p>
                    </div>
                </div>
            )}

            {/* ── Empty State ────────────────────────── */}
            {!isLoading && !error && tours.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] bg-[var(--canvas-glass)] py-24 backdrop-blur-xl">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--copper)]/10">
                        <RouteIcon size={28} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold text-[var(--text-primary)]">Henüz tur eklenmedi</h3>
                    <p className="mt-1.5 max-w-xs text-center text-[13px] text-[var(--text-secondary)]">
                        Ziyaretçileriniz için ilk gezi rotasını oluşturun.
                    </p>
                    <button
                        onClick={() => setDrawerOpen(true)}
                        className="mt-6 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.98]"
                    >
                        <Plus size={16} strokeWidth={2} />
                        İlk Turunuzu Oluşturun
                    </button>
                </div>
            )}

            {/* ── Tour Cards Grid ────────────────────── */}
            {!isLoading && tours.length > 0 && (
                <>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {tours.map((tour) => {
                            const museum = museums.find((m) => m.id === tour.museum_id)
                            return (
                                <div
                                    key={tour.id}
                                    className="bento-card group relative flex flex-col rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl transition-all hover:border-[var(--copper)]/20"
                                >
                                    {/* Ambient glow on hover */}
                                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[var(--copper)] opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-[0.06]" />

                                    {/* Top: Icon + Badges */}
                                    <div className="flex items-start justify-between">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--copper)]/10">
                                            <RouteIcon size={18} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {tour.is_default && (
                                                <span className="flex items-center gap-1 rounded-lg bg-[var(--copper)]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--copper-light)]">
                                                    <Star size={9} strokeWidth={2} />
                                                    Varsayılan
                                                </span>
                                            )}
                                            {tour.estimated_minutes && (
                                                <span className="flex items-center gap-1 rounded-lg bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                                    <Clock size={10} strokeWidth={2} />
                                                    {tour.estimated_minutes} dk
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <div className="mt-4 flex-1">
                                        <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                                            {tour.name}
                                        </h3>
                                        {tour.description && (
                                            <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                                                {tour.description}
                                            </p>
                                        )}
                                    </div>

                                    {/* Footer: Museum tag */}
                                    {museum && (
                                        <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                                            <p className="text-[10px] font-medium text-[var(--copper-light)]">
                                                {museum.name}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    <div className="mt-6 text-[12px] text-[var(--text-muted)]">
                        <p>{tours.length} tur gösteriliyor</p>
                    </div>
                </>
            )}

            {/* ── Drawer ─────────────────────────────── */}
            <AddTourDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                preselectedMuseumId={selectedMuseumId}
            />
        </div>
    )
}
