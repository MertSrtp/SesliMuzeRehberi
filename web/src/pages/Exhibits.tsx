import { useEffect, useState } from 'react'
import {
    Plus,
    Frame,
    Loader2,
    Filter,
    Hash,
} from 'lucide-react'
import { useExhibitStore } from '../store/exhibitStore'
import { useMuseumStore } from '../store/museumStore'
import AddExhibitDrawer from '../components/exhibits/AddExhibitDrawer'

export default function ExhibitsPage() {
    const { exhibits, isLoading, error, fetchExhibits } = useExhibitStore()
    const { museums, fetchMuseums } = useMuseumStore()
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [selectedMuseumId, setSelectedMuseumId] = useState<string>('')

    useEffect(() => {
        if (museums.length === 0) fetchMuseums()
    }, [museums.length, fetchMuseums])

    useEffect(() => {
        fetchExhibits(selectedMuseumId || undefined)
    }, [selectedMuseumId, fetchExhibits])

    return (
        <div>
            {/* ── Header ─────────────────────────────── */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Eserler</h1>
                    <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-[var(--text-secondary)]">
                        Koleksiyonunuzdaki eserleri yönetin, sesli rehber içeriklerini düzenleyin.
                    </p>
                </div>
                <button
                    onClick={() => setDrawerOpen(true)}
                    className="flex shrink-0 items-center gap-2 self-start rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:shadow-xl hover:shadow-[var(--copper-glow)] hover:brightness-110 active:scale-[0.98]"
                >
                    <Plus size={16} strokeWidth={2} />
                    Eser Ekle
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
                    {exhibits.length} eser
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
                        <p className="text-[13px] text-[var(--text-muted)]">Eserler yükleniyor...</p>
                    </div>
                </div>
            )}

            {/* ── Empty State ────────────────────────── */}
            {!isLoading && !error && exhibits.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] bg-[var(--canvas-glass)] py-24 backdrop-blur-xl">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--copper)]/10">
                        <Frame size={28} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold text-[var(--text-primary)]">Henüz eser eklenmedi</h3>
                    <p className="mt-1.5 max-w-xs text-center text-[13px] text-[var(--text-secondary)]">
                        Koleksiyonunuza ilk eseri ekleyerek sesli rehber içeriklerinizi oluşturmaya başlayın.
                    </p>
                    <button
                        onClick={() => setDrawerOpen(true)}
                        className="mt-6 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.98]"
                    >
                        <Plus size={16} strokeWidth={2} />
                        İlk Eserinizi Ekleyin
                    </button>
                </div>
            )}

            {/* ── Gallery Grid ───────────────────────── */}
            {!isLoading && exhibits.length > 0 && (
                <>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {exhibits.map((exhibit) => {
                            const museum = museums.find((m) => m.id === exhibit.museum_id)
                            return (
                                <div
                                    key={exhibit.id}
                                    className="bento-card group relative flex aspect-[3/4] cursor-pointer flex-col justify-end overflow-hidden rounded-2xl border border-[var(--border-glass)]"
                                >
                                    {/* Background Image */}
                                    {exhibit.image_url ? (
                                        <div className="museum-bg absolute inset-0">
                                            <img
                                                src={exhibit.image_url}
                                                alt={exhibit.title}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                    ) : (
                                        <div className="absolute inset-0 bg-gradient-to-br from-[var(--canvas-elevated)] to-[var(--canvas)]" />
                                    )}

                                    {/* Gradient overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10" />

                                    {/* Order index badge — top right */}
                                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-black/40 px-2 py-1 backdrop-blur-sm">
                                        <Hash size={10} strokeWidth={2} className="text-[var(--copper-light)]" />
                                        <span className="text-[11px] font-bold text-white">{exhibit.order_index}</span>
                                    </div>

                                    {/* Era badge — top left */}
                                    {exhibit.era && (
                                        <div className="absolute left-3 top-3">
                                            <span className="rounded-lg bg-[var(--copper)]/20 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-[var(--copper-light)] backdrop-blur-sm">
                                                {exhibit.era}
                                            </span>
                                        </div>
                                    )}

                                    {/* Content plaque — bottom */}
                                    <div className="relative p-5">
                                        <h3 className="text-[15px] font-bold leading-tight text-white drop-shadow-lg">
                                            {exhibit.title}
                                        </h3>
                                        {exhibit.description && (
                                            <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-white/60">
                                                {exhibit.description}
                                            </p>
                                        )}
                                        {museum && (
                                            <p className="mt-2 text-[10px] font-medium text-[var(--copper-light)]">
                                                {museum.name}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    <div className="mt-6 text-[12px] text-[var(--text-muted)]">
                        <p>{exhibits.length} eser gösteriliyor</p>
                    </div>
                </>
            )}

            {/* ── Drawer ─────────────────────────────── */}
            <AddExhibitDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                preselectedMuseumId={selectedMuseumId}
            />
        </div>
    )
}
