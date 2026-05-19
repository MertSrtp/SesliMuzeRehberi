import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Building2,
    Frame,
    Headphones,
    Route as RouteIcon,
    MessageSquareMore,
    QrCode,
    TrendingUp,
    Clock,
    Plus,
    ArrowUpRight,
    Star,
    Activity,
    Zap,
    BarChart3,
    Settings,
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useDashboardStore } from '../store/dashboardStore'
import { supabase } from '../lib/supabase'

/* ── Types ───────────────────────────────────────── */
interface RecentMuseum {
    id: string
    name: string
    city: string | null
    cover_image_url: string | null
    is_active: boolean
}

interface RecentExhibit {
    id: string
    title: string
    era: string | null
    image_url: string | null
    museum_name: string | null
}

interface RecentComment {
    id: string
    content: string
    rating: number | null
    created_at: string
    status: string
    museum_name: string | null
    user_name: string | null
}

/* ── Helpers ─────────────────────────────────────── */
function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime()
    const m = Math.floor(diff / 60000)
    if (m < 1) return 'az önce'
    if (m < 60) return `${m} dk önce`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h} sa önce`
    const d = Math.floor(h / 24)
    return `${d} gün önce`
}

/* ── Component ───────────────────────────────────── */
export default function DashboardPage() {
    const profile = useAuthStore((s) => s.profile)
    const user = useAuthStore((s) => s.user)
    const navigate = useNavigate()

    const { stats, loading: statsLoading, fetchStats, subscribeToDashboard, unsubscribe } = useDashboardStore()

    const [recentMuseums, setRecentMuseums] = useState<RecentMuseum[]>([])
    const [recentExhibits, setRecentExhibits] = useState<RecentExhibit[]>([])
    const [recentComments, setRecentComments] = useState<RecentComment[]>([])
    const [loading, setLoading] = useState(true)

    const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Admin'
    const isSuperAdmin = profile?.role === 'super_admin'

    useEffect(() => {
        async function load() {
            try {
                // Stats (store üzerinden)
                await fetchStats()

                // Recent museums
                const { data: mus } = await supabase.from('museums').select('id, name, city, cover_image_url, is_active').order('created_at', { ascending: false }).limit(4)
                if (mus) setRecentMuseums(mus)

                // Recent exhibits
                const { data: exh } = await supabase.from('exhibits').select('id, title, era, image_url, museums(name)').order('created_at', { ascending: false }).limit(6)
                if (exh) setRecentExhibits(exh.map((e: any) => ({ ...e, museum_name: e.museums?.name ?? null })))

                // Recent comments (müze bazlı)
                const { data: com } = await supabase.from('comments').select('id, content, rating, created_at, status, museums(name), profiles(full_name)').order('created_at', { ascending: false }).limit(5)
                if (com) setRecentComments(com.map((c: any) => ({ ...c, museum_name: c.museums?.name ?? null, user_name: c.profiles?.full_name ?? null })))
            } catch (e) {
                console.warn('[Dashboard] load error:', e)
            } finally {
                setLoading(false)
            }
        }
        load()

        // Real-time abonelik
        subscribeToDashboard()

        return () => {
            unsubscribe()
        }
    }, [])

    const isLoading = loading || statsLoading

    const statCards = [
        { label: 'Müze', value: stats.museums, icon: Building2, color: 'var(--copper)', path: '/museums' },
        { label: 'Eser', value: stats.exhibits, icon: Frame, color: 'var(--gold)', path: '/exhibits' },
        { label: 'Tur', value: stats.tours, icon: RouteIcon, color: '#34d399', path: '/tours' },
        { label: 'Ses Dosyası', value: stats.audioFiles, icon: Headphones, color: 'var(--copper-light)', path: '/audio-qr' },
    ]

    const quickActions = [
        { label: 'Müze Ekle', icon: Building2, path: '/museums', color: 'var(--copper)' },
        { label: 'Eser Ekle', icon: Frame, path: '/exhibits', color: 'var(--gold)' },
        { label: 'Tur Oluştur', icon: RouteIcon, path: '/tours', color: '#34d399' },
        { label: 'Ses & QR', icon: QrCode, path: '/audio-qr', color: 'var(--copper-light)' },
        ...(isSuperAdmin ? [{ label: 'Yorumlar', icon: MessageSquareMore, path: '/comments', color: '#f59e0b' }] : []),
        { label: 'Ayarlar', icon: Settings, path: '/settings', color: '#94a3b8' },
    ]

    return (
        <div className="space-y-5">

            {/* ═══ ROW 1: Hero + Quick Actions ═══════════ */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

                {/* Hero Welcome — 2/3 */}
                <div className="bento-card relative overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] backdrop-blur-xl lg:col-span-2">
                    <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[var(--copper)] opacity-[0.05] blur-3xl" />
                    <div className="absolute -bottom-8 -left-8 h-36 w-36 rounded-full bg-[var(--gold)] opacity-[0.04] blur-3xl" />
                    <div className="absolute right-6 top-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--copper)]/10 to-[var(--gold)]/5">
                        <Activity size={32} strokeWidth={1.2} className="text-[var(--copper-light)]" />
                    </div>
                    <div className="relative p-7">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--copper-light)]">Komuta Merkezi</p>
                        <h1 className="mt-2 text-[26px] font-bold tracking-tight text-[var(--text-primary)]">
                            Hoş geldiniz, {displayName} 👋
                        </h1>
                        <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[var(--text-secondary)]">
                            Müzelerinizin dijital dünyasını buradan yönetin. Hızlı aksiyonlar, canlı istatistikler ve son aktiviteler tek bir ekranda.
                        </p>

                        {/* Inline mini stats */}
                        <div className="mt-5 flex flex-wrap gap-2">
                            {statCards.map((s) => (
                                <button
                                    key={s.label}
                                    onClick={() => navigate(s.path)}
                                    className="flex items-center gap-2 rounded-xl border border-[var(--border-glass)] bg-white/[0.03] px-3 py-2 transition-all hover:bg-white/[0.06] hover:border-[var(--copper)]/20 active:scale-[0.97]"
                                >
                                    <s.icon size={13} strokeWidth={1.5} style={{ color: s.color }} />
                                    <span className="text-[16px] font-bold text-[var(--text-primary)]">{isLoading ? '—' : s.value}</span>
                                    <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{s.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Quick Actions — 1/3 */}
                <div className="bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 backdrop-blur-xl">
                    <div className="flex items-center gap-2">
                        <Zap size={14} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Hızlı Aksiyonlar</p>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                        {quickActions.map((a) => (
                            <button
                                key={a.label}
                                onClick={() => navigate(a.path)}
                                className="group flex flex-col items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3 transition-all hover:bg-white/[0.05] hover:border-[var(--copper)]/20 active:scale-[0.96]"
                            >
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors" style={{ background: `${a.color}12` }}>
                                    <a.icon size={15} strokeWidth={1.5} style={{ color: a.color }} />
                                </div>
                                <span className="text-[10px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">{a.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* ═══ ROW 2: Stat Cards ════════════════════ */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                    { label: 'Toplam Müze', value: stats.museums, icon: Building2, color: 'var(--copper)', path: '/museums', trend: '+%100' },
                    { label: 'Aktif Eser', value: stats.exhibits, icon: Frame, color: 'var(--gold)', path: '/exhibits', trend: 'Canlı' },
                    { label: 'Bekleyen Yorum', value: stats.pendingComments, icon: MessageSquareMore, color: '#f59e0b', path: '/comments', trend: 'Moderasyon' },
                    { label: 'Ses Dosyası', value: stats.audioFiles, icon: Headphones, color: 'var(--copper-light)', path: '/audio-qr', trend: 'Medya' },
                ].map((s) => (
                    <button
                        key={s.label}
                        onClick={() => navigate(s.path)}
                        className="bento-card group relative overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 text-left backdrop-blur-xl transition-all hover:border-[var(--copper)]/20"
                    >
                        <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-[0.08]" style={{ background: s.color }} />
                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{s.label}</p>
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${s.color}15` }}>
                                <s.icon size={14} strokeWidth={1.5} style={{ color: s.color }} />
                            </div>
                        </div>
                        <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                            {isLoading ? '—' : s.value}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-1 text-[10px] text-emerald-400">
                                <TrendingUp size={10} strokeWidth={2} />
                                <span>{s.trend}</span>
                            </div>
                            <ArrowUpRight size={13} strokeWidth={1.5} className="text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                    </button>
                ))}
            </div>

            {/* ═══ ROW 3: Recent Museums + Comments ═════ */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">

                {/* Recent Museums — 3/5 */}
                <div className="bento-card flex flex-col rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl lg:col-span-3" style={{ minHeight: 280 }}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Building2 size={14} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Son Eklenen Müzeler</p>
                        </div>
                        <button onClick={() => navigate('/museums')} className="flex items-center gap-1 text-[11px] font-medium text-[var(--copper-light)] transition-colors hover:text-[var(--copper)]">
                            Tümü <ArrowUpRight size={11} />
                        </button>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {isLoading && <p className="col-span-full py-8 text-center text-[12px] text-[var(--text-muted)]">Yükleniyor...</p>}
                        {!isLoading && recentMuseums.length === 0 && (
                            <button onClick={() => navigate('/museums')} className="col-span-full flex flex-col items-center rounded-xl border border-dashed border-[var(--border-glass)] py-8 transition-colors hover:border-[var(--copper)]/30">
                                <Plus size={20} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                <span className="mt-2 text-[11px] text-[var(--text-secondary)]">İlk müzenizi ekleyin</span>
                            </button>
                        )}
                        {!isLoading && recentMuseums.map((m) => (
                            <button
                                key={m.id}
                                onClick={() => navigate('/museums')}
                                className="group relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] transition-all hover:border-[var(--copper)]/20"
                            >
                                <div className="aspect-[3/2] overflow-hidden">
                                    {m.cover_image_url ? (
                                        <img src={m.cover_image_url} alt={m.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--copper)]/5 to-[var(--gold)]/5">
                                            <Building2 size={24} strokeWidth={1} className="text-[var(--text-muted)]" />
                                        </div>
                                    )}
                                </div>
                                <div className="p-2.5">
                                    <p className="truncate text-[11px] font-semibold text-[var(--text-primary)]">{m.name}</p>
                                    <p className="truncate text-[9px] text-[var(--text-muted)]">{m.city || 'Konum belirtilmemiş'}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Pending Comments / Activity — 2/5 */}
                <div className="bento-card flex flex-col rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl lg:col-span-2" style={{ minHeight: 280, maxHeight: 420 }}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <MessageSquareMore size={14} strokeWidth={1.5} className="text-amber-400" />
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Son Yorumlar</p>
                            {stats.pendingComments > 0 && (
                                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500/20 px-1 text-[8px] font-bold text-amber-400">
                                    {stats.pendingComments}
                                </span>
                            )}
                        </div>
                        {isSuperAdmin && (
                            <button onClick={() => navigate('/comments')} className="flex items-center gap-1 text-[11px] font-medium text-[var(--copper-light)] transition-colors hover:text-[var(--copper)]">
                                Modere Et <ArrowUpRight size={11} />
                            </button>
                        )}
                    </div>

                    <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto">
                        {isLoading && <p className="py-8 text-center text-[12px] text-[var(--text-muted)]">Yükleniyor...</p>}
                        {!isLoading && recentComments.length === 0 && (
                            <p className="py-8 text-center text-[12px] text-[var(--text-muted)]">Henüz yorum yok.</p>
                        )}
                        {!isLoading && recentComments.map((c) => (
                            <div key={c.id} className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3 transition-colors hover:bg-white/[0.04]">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--copper)]/10 text-[8px] font-bold text-[var(--copper-light)]">
                                            {(c.user_name || 'A')[0].toUpperCase()}
                                        </div>
                                        <span className="text-[11px] font-semibold text-[var(--text-primary)]">{c.user_name || 'Anonim'}</span>
                                    </div>
                                    <span className={`rounded px-1 py-0.5 text-[8px] font-bold uppercase ${c.status === 'pending' ? 'bg-amber-500/15 text-amber-400' :
                                            c.status === 'approved' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                                        }`}>{c.status === 'pending' ? 'Bekliyor' : c.status === 'approved' ? 'Onaylı' : 'Reddedildi'}</span>
                                </div>
                                <p className="mt-1.5 line-clamp-1 text-[10px] text-[var(--text-secondary)]">{c.content}</p>
                                <div className="mt-1 flex items-center justify-between">
                                    <span className="text-[9px] text-[var(--text-muted)]">{c.museum_name || '—'}</span>
                                    {c.rating && (
                                        <span className="flex items-center gap-0.5 text-amber-400">
                                            {Array.from({ length: c.rating }, (_, i) => (
                                                <Star key={i} size={8} strokeWidth={0} fill="currentColor" />
                                            ))}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ═══ ROW 4: Recent Exhibits + System ══════ */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">

                {/* Recent Exhibits — 3/5 */}
                <div className="bento-card flex flex-col rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl lg:col-span-3" style={{ minHeight: 280 }}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Frame size={14} strokeWidth={1.5} className="text-[var(--gold)]" />
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Son Eklenen Eserler</p>
                        </div>
                        <button onClick={() => navigate('/exhibits')} className="flex items-center gap-1 text-[11px] font-medium text-[var(--copper-light)] transition-colors hover:text-[var(--copper)]">
                            Galeri <ArrowUpRight size={11} />
                        </button>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {isLoading && <p className="col-span-full py-8 text-center text-[12px] text-[var(--text-muted)]">Yükleniyor...</p>}
                        {!isLoading && recentExhibits.length === 0 && (
                            <button onClick={() => navigate('/exhibits')} className="col-span-full flex flex-col items-center rounded-xl border border-dashed border-[var(--border-glass)] py-8 transition-colors hover:border-[var(--copper)]/30">
                                <Plus size={20} strokeWidth={1.5} className="text-[var(--gold)]" />
                                <span className="mt-2 text-[11px] text-[var(--text-secondary)]">İlk eserinizi ekleyin</span>
                            </button>
                        )}
                        {!isLoading && recentExhibits.map((e) => (
                            <button
                                key={e.id}
                                onClick={() => navigate('/exhibits')}
                                className="group relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] transition-all hover:border-[var(--copper)]/20"
                            >
                                <div className="aspect-[4/3] overflow-hidden">
                                    {e.image_url ? (
                                        <img src={e.image_url} alt={e.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--gold)]/5 to-[var(--copper)]/5">
                                            <Frame size={20} strokeWidth={1} className="text-[var(--text-muted)]" />
                                        </div>
                                    )}
                                </div>
                                <div className="p-2.5">
                                    <p className="truncate text-[11px] font-semibold text-[var(--text-primary)]">{e.title}</p>
                                    <div className="mt-0.5 flex items-center justify-between">
                                        <p className="truncate text-[9px] text-[var(--text-muted)]">{e.museum_name || '—'}</p>
                                        {e.era && <span className="rounded bg-[var(--copper)]/10 px-1 py-0.5 text-[7px] font-bold text-[var(--copper-light)]">{e.era}</span>}
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* System Overview — 2/5 */}
                <div className="bento-card flex flex-col gap-4 rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl lg:col-span-2" style={{ minHeight: 280 }}>
                    <div className="flex items-center gap-2">
                        <BarChart3 size={14} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Sistem Özeti</p>
                    </div>

                    {/* Progress bars */}
                    {[
                        { label: 'Müze Kapasitesi', current: stats.museums, max: 20, color: 'var(--copper)' },
                        { label: 'Eser Kapasitesi', current: stats.exhibits, max: 500, color: 'var(--gold)' },
                        { label: 'Ses Kapsamı', current: stats.audioFiles, max: Math.max(stats.exhibits, 1), color: '#34d399', suffix: `/ ${stats.exhibits} eser` },
                    ].map((b) => {
                        const pct = Math.min((b.current / b.max) * 100, 100)
                        return (
                            <div key={b.label}>
                                <div className="flex items-center justify-between">
                                    <p className="text-[10px] font-medium text-[var(--text-secondary)]">{b.label}</p>
                                    <p className="text-[10px] font-semibold text-[var(--text-primary)]">
                                        {isLoading ? '—' : b.suffix ? `${b.current} ${b.suffix}` : `${b.current} / ${b.max}`}
                                    </p>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                                    <div
                                        className="h-full rounded-full transition-all duration-1000"
                                        style={{
                                            width: isLoading ? '0%' : `${pct}%`,
                                            background: `linear-gradient(90deg, ${b.color}, ${b.color}88)`,
                                            boxShadow: `0 0 8px ${b.color}40`,
                                        }}
                                    />
                                </div>
                            </div>
                        )
                    })}

                    {/* Quick navigation */}
                    <div className="mt-auto border-t border-[var(--border-subtle)] pt-4">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kısayollar</p>
                        <div className="space-y-1.5">
                            {[
                                { label: 'Tur Yönetimi', icon: RouteIcon, path: '/tours' },
                                { label: 'QR Kod Oluştur', icon: QrCode, path: '/audio-qr' },
                                { label: 'Sistem Ayarları', icon: Settings, path: '/settings' },
                            ].map((s) => (
                                <button
                                    key={s.label}
                                    onClick={() => navigate(s.path)}
                                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]"
                                >
                                    <s.icon size={13} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                                    <span className="flex-1 text-[11px] text-[var(--text-secondary)]">{s.label}</span>
                                    <ArrowUpRight size={11} className="text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Activity pulse */}
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/10 bg-emerald-500/5 px-3 py-2">
                        <div className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                        </div>
                        <span className="text-[10px] font-medium text-emerald-400">Sistem çalışıyor — Tüm servisler aktif</span>
                    </div>
                </div>
            </div>

            {/* ═══ ROW 5: Activity Timeline ═════════════ */}
            <div className="bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Clock size={14} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Aktivite Zaman Çizelgesi</p>
                    </div>
                    <span className="flex items-center gap-1.5 rounded-md bg-[var(--copper)]/15 px-2 py-0.5 text-[9px] font-bold text-[var(--copper-light)]">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--copper-light)] opacity-75" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--copper-light)]" />
                        </span>
                        CANLI
                    </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                    {isLoading && <p className="col-span-full py-6 text-center text-[12px] text-[var(--text-muted)]">Yükleniyor...</p>}
                    {!isLoading && recentComments.length === 0 && <p className="col-span-full py-6 text-center text-[12px] text-[var(--text-muted)]">Henüz aktivite yok.</p>}
                    {!isLoading && recentComments.map((a, i) => (
                        <div key={a.id} className="flex items-start gap-3 border-b border-[var(--border-subtle)] py-3 last:border-0">
                            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[0.04] text-[10px] font-bold text-[var(--text-muted)]">{i + 1}</div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[12px] leading-snug text-[var(--text-primary)]">
                                    <span className="font-semibold">{a.user_name || 'Anonim'}</span>
                                    {' — '}
                                    <span className="text-[var(--text-secondary)]">{a.content?.slice(0, 60)}{(a.content?.length ?? 0) > 60 ? '...' : ''}</span>
                                </p>
                                <div className="mt-0.5 flex items-center gap-2">
                                    <span className="text-[9px] text-[var(--text-muted)]">{timeAgo(a.created_at)}</span>
                                    <span className="text-[9px] text-[var(--text-muted)]">•</span>
                                    <span className="text-[9px] text-[var(--copper-light)]">{a.museum_name}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
