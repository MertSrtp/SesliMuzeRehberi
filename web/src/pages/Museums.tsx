import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Plus,
    Frame,
    Users,
    MapPin,
    Building2,
    Loader2,
    Search,
    Globe,
    Download,
    CheckSquare,
    Square,
    AlertCircle,
} from 'lucide-react'
import { useMuseumStore } from '../store/museumStore'
import { useAuthStore } from '../store/authStore'
import AddMuseumDrawer from '../components/museums/AddMuseumDrawer'

const AI_BACKEND = import.meta.env.VITE_AI_BACKEND_URL || 'http://localhost:3001'

/* ── Status styles ───────────────────────────────── */
const statusStyles: Record<string, string> = {
    active: 'bg-emerald-400/10 text-emerald-400 ring-1 ring-emerald-400/20',
    maintenance: 'bg-amber-400/10 text-amber-400 ring-1 ring-amber-400/20',
    inactive: 'bg-zinc-400/10 text-zinc-500 ring-1 ring-zinc-400/20',
}

/* ── External Museum Type ────────────────────────── */
interface ExternalMuseum {
    osm_id: number
    name: string
    lat: number
    lon: number
    city: string
    address: string | null
}

export default function MuseumsPage() {
    const { museums, isLoading, error, fetchMuseums } = useMuseumStore()
    const profile = useAuthStore((s) => s.profile)
    const user = useAuthStore((s) => s.user)
    const isSuperAdmin = profile?.role === 'super_admin'
    const [drawerOpen, setDrawerOpen] = useState(false)
    const navigate = useNavigate()

    // ── Search state ────────────────────────────────
    const [searchCity, setSearchCity] = useState('')
    const [searchResults, setSearchResults] = useState<ExternalMuseum[]>([])
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
    const [isSearching, setIsSearching] = useState(false)
    const [isImporting, setIsImporting] = useState(false)
    const [searchError, setSearchError] = useState<string | null>(null)
    const [importResult, setImportResult] = useState<string | null>(null)

    useEffect(() => {
        fetchMuseums()
    }, [fetchMuseums])

    // ── Search Handler ──────────────────────────────
    const handleSearch = async () => {
        if (!searchCity.trim()) return
        setIsSearching(true)
        setSearchError(null)
        setSearchResults([])
        setSelectedIds(new Set())
        setImportResult(null)

        try {
            const res = await fetch(`${AI_BACKEND}/api/dataset/search-external`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ city: searchCity.trim() }),
            })
            const data = await res.json()
            if (!data.success) throw new Error(data.error)
            setSearchResults(data.results || [])
            if (data.results?.length === 0) {
                setSearchError('Bu şehirde müze bulunamadı. Farklı bir isim deneyin.')
            }
        } catch (err: any) {
            setSearchError(err.message || 'Arama sırasında hata oluştu.')
        } finally {
            setIsSearching(false)
        }
    }

    // ── Toggle Selection ────────────────────────────
    const toggleSelect = (osmId: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(osmId)) next.delete(osmId)
            else next.add(osmId)
            return next
        })
    }

    const toggleAll = () => {
        if (selectedIds.size === searchResults.length) {
            setSelectedIds(new Set())
        } else {
            setSelectedIds(new Set(searchResults.map((r) => r.osm_id)))
        }
    }

    // ── Import Handler ──────────────────────────────
    const handleImport = async () => {
        if (selectedIds.size === 0) return
        setIsImporting(true)
        setImportResult(null)

        const selected = searchResults.filter((r) => selectedIds.has(r.osm_id))
        try {
            const res = await fetch(`${AI_BACKEND}/api/dataset/import-museums`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    museums: selected,
                    admin_id: user?.id,
                }),
            })
            const data = await res.json()
            if (!data.success) throw new Error(data.error)

            setImportResult(`✅ ${data.imported} müze eklendi${data.skipped > 0 ? `, ${data.skipped} zaten mevcuttu` : ''}`)
            setSelectedIds(new Set())
            fetchMuseums()
        } catch (err: any) {
            setSearchError(err.message || 'Aktarma sırasında hata oluştu.')
        } finally {
            setIsImporting(false)
        }
    }

    return (
        <div>
            {/* ── Header ─────────────────────────────── */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Müzeler</h1>
                    <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-[var(--text-secondary)]">
                        Müze portföyünüzü yönetin, sesli rehber noktalarını yapılandırın ve ziyaretçi etkileşimini takip edin.
                    </p>
                </div>
                {isSuperAdmin && (
                    <button
                        onClick={() => setDrawerOpen(true)}
                        className="flex shrink-0 items-center gap-2 self-start rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:shadow-xl hover:shadow-[var(--copper-glow)] hover:brightness-110 active:scale-[0.98]"
                    >
                        <Plus size={16} strokeWidth={2} />
                        Müze Ekle
                    </button>
                )}
            </div>

            {/* ── Error State ────────────────────────── */}
            {error && (
                <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-[13px] text-red-400">
                    {error}
                </div>
            )}

            {/* ── Loading State ──────────────────────── */}
            {isLoading && (
                <div className="flex items-center justify-center py-32">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 size={28} strokeWidth={1.5} className="animate-spin text-[var(--copper-light)]" />
                        <p className="text-[13px] text-[var(--text-muted)]">Müzeler yükleniyor...</p>
                    </div>
                </div>
            )}

            {/* ── Empty State ────────────────────────── */}
            {!isLoading && !error && museums.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] bg-[var(--canvas-glass)] py-24 backdrop-blur-xl">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--copper)]/10">
                        <Building2 size={28} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold text-[var(--text-primary)]">Henüz müze eklenmedi</h3>
                    <p className="mt-1.5 max-w-xs text-center text-[13px] text-[var(--text-secondary)]">
                        Sesli rehberlerinizi ve eserlerinizi yönetmeye başlamak için ilk müzenizi ekleyin.
                    </p>
                    <button
                        onClick={() => setDrawerOpen(true)}
                        className="mt-6 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.98]"
                    >
                        <Plus size={16} strokeWidth={2} />
                        İlk Müzenizi Ekleyin
                    </button>
                </div>
            )}

            {/* ── Card Grid ──────────────────────────── */}
            {!isLoading && museums.length > 0 && (
                <>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {museums.map((museum) => {
                            const status = museum.is_active ? 'active' : 'inactive'
                            const coverImg = museum.cover_image_url || '/museum-louvre.png'
                            return (
                                <div
                                    key={museum.id}
                                    onClick={() => navigate(`/museums/${museum.id}`)}
                                    className="bento-card group relative cursor-pointer overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] transition-all hover:border-[var(--copper)]/25 hover:shadow-lg hover:shadow-[var(--copper-glow)]"
                                >
                                    <div className="relative aspect-[16/9] overflow-hidden">
                                        <img src={coverImg} alt={museum.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                                        <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyles[status]}`}>
                                            {status === 'active' ? 'Aktif' : 'Pasif'}
                                        </span>
                                        <div className="absolute bottom-0 left-0 right-0 p-4">
                                            <h2 className="text-lg font-bold tracking-tight text-white drop-shadow-lg">{museum.name}</h2>
                                            {museum.city && (
                                                <div className="mt-1 flex items-center gap-1 text-[11px] text-white/70">
                                                    <MapPin size={11} strokeWidth={1.5} />
                                                    {museum.city}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                                        <div className="flex flex-1 items-center justify-center gap-2 py-3">
                                            <Users size={13} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                            <span className="text-[12px] font-semibold text-[var(--text-primary)]">—</span>
                                            <span className="text-[10px] font-medium text-[var(--text-muted)]">Ziyaretçi</span>
                                        </div>
                                        <div className="flex flex-1 items-center justify-center gap-2 py-3">
                                            <Frame size={13} strokeWidth={1.5} className="text-[var(--gold)]" />
                                            <span className="text-[12px] font-semibold text-[var(--text-primary)]">—</span>
                                            <span className="text-[10px] font-medium text-[var(--text-muted)]">Eser</span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    <div className="mt-6 flex items-center justify-between text-[12px] text-[var(--text-muted)]">
                        <p>{museums.length} müze gösteriliyor</p>
                    </div>
                </>
            )}

            {/* ═══════════════════════════════════════════
                CANLI MÜZE ARAMA & İÇE AKTARMA PANELİ
                (Sadece Süper Admin görür)
            ═══════════════════════════════════════════ */}
            {isSuperAdmin && (
                <div className="mt-10 bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                    {/* Panel Header */}
                    <div className="flex items-center gap-3 mb-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
                            <Globe size={18} strokeWidth={1.5} className="text-emerald-400" />
                        </div>
                        <div>
                            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">🌍 Canlı Müze Arama</h2>
                            <p className="text-[11px] text-[var(--text-muted)]">OpenStreetMap veritabanından şehirdeki müzeleri bulun ve içe aktarın</p>
                        </div>
                    </div>

                    {/* Search Input */}
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search size={14} strokeWidth={1.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                            <input
                                type="text"
                                value={searchCity}
                                onChange={(e) => setSearchCity(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="Şehir adı girin... (ör: İstanbul, Ankara, İzmir)"
                                className="w-full rounded-xl border border-[var(--border-glass)] bg-white/[0.03] py-3 pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all focus:border-[var(--copper)]/40 focus:ring-2 focus:ring-[var(--copper)]/10"
                            />
                        </div>
                        <button
                            onClick={handleSearch}
                            disabled={isSearching || !searchCity.trim()}
                            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                        >
                            {isSearching ? (
                                <Loader2 size={15} className="animate-spin" />
                            ) : (
                                <Search size={15} strokeWidth={2} />
                            )}
                            {isSearching ? 'Aranıyor...' : 'Müzeleri Bul'}
                        </button>
                    </div>

                    {/* Search Error */}
                    {searchError && (
                        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-[12px] text-amber-400">
                            <AlertCircle size={14} strokeWidth={1.5} />
                            {searchError}
                        </div>
                    )}

                    {/* Import Result */}
                    {importResult && (
                        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-[12px] font-medium text-emerald-400">
                            {importResult}
                        </div>
                    )}

                    {/* Search Results */}
                    {searchResults.length > 0 && (
                        <div className="mt-5">
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    {searchResults.length} müze bulundu
                                </p>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={toggleAll}
                                        className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--copper-light)] transition-colors hover:text-[var(--copper)]"
                                    >
                                        {selectedIds.size === searchResults.length ? <CheckSquare size={14} /> : <Square size={14} />}
                                        {selectedIds.size === searchResults.length ? 'Tümünü Kaldır' : 'Tümünü Seç'}
                                    </button>
                                    {selectedIds.size > 0 && (
                                        <button
                                            onClick={handleImport}
                                            disabled={isImporting}
                                            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2 text-[11px] font-semibold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
                                        >
                                            {isImporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} strokeWidth={2} />}
                                            {isImporting ? 'Aktarılıyor...' : `${selectedIds.size} Müze Aktar`}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Results List */}
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                                {searchResults.map((r) => {
                                    const isSelected = selectedIds.has(r.osm_id)
                                    return (
                                        <button
                                            key={r.osm_id}
                                            onClick={() => toggleSelect(r.osm_id)}
                                            className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all ${
                                                isSelected
                                                    ? 'border-[var(--copper)]/30 bg-[var(--copper)]/5'
                                                    : 'border-[var(--border-subtle)] bg-white/[0.02] hover:bg-white/[0.04]'
                                            }`}
                                        >
                                            {isSelected ? (
                                                <CheckSquare size={18} strokeWidth={1.5} className="shrink-0 text-[var(--copper-light)]" />
                                            ) : (
                                                <Square size={18} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[13px] font-semibold text-[var(--text-primary)]">{r.name}</p>
                                                <div className="mt-1 flex items-center gap-3 text-[10px] text-[var(--text-muted)]">
                                                    <span className="flex items-center gap-1">
                                                        <MapPin size={10} strokeWidth={1.5} />
                                                        {r.city}
                                                    </span>
                                                    {r.address && (
                                                        <>
                                                            <span className="text-white/20">·</span>
                                                            <span className="truncate">{r.address}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-[9px] font-mono text-[var(--text-muted)]">
                                                    {r.lat.toFixed(4)}, {r.lon.toFixed(4)}
                                                </p>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Drawer (super_admin only) ────────── */}
            {isSuperAdmin && <AddMuseumDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />}
        </div>
    )
}
