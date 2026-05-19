import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
    Loader2, ArrowLeft, Image as ImageIcon, MapPin, 
    Plus, Frame, Route as RouteIcon, MessageSquareMore, Check, Star, Clock, Edit2, Trash2, Sparkles, BarChart3
} from 'lucide-react'

// Stores
import { useMuseumStore } from '../store/museumStore'
import { useExhibitStore, type Exhibit } from '../store/exhibitStore'
import { useTourStore, type Tour } from '../store/tourStore'
import { useCommentStore } from '../store/commentStore'

// Components
import AddExhibitDrawer from '../components/exhibits/AddExhibitDrawer'
import AddTourDrawer from '../components/tours/AddTourDrawer'

type Tab = 'info' | 'exhibits' | 'tours' | 'comments'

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

function StarRating({ rating }: { rating: number }) {
    return (
        <span className="flex items-center gap-0.5">
            {Array.from({ length: 5 }, (_, i) => (
                <Star
                    key={i}
                    size={14}
                    strokeWidth={i < rating ? 0 : 1.5}
                    fill={i < rating ? 'var(--copper-light)' : 'transparent'}
                    className={i < rating ? 'text-[var(--copper-light)]' : 'text-white/10'}
                />
            ))}
        </span>
    )
}

const statusBadge: Record<string, { label: string; cls: string }> = {
    approved: { label: 'Onaylı', cls: 'bg-emerald-400/10 text-emerald-400 ring-1 ring-emerald-400/20' },
    pending:  { label: 'Beklemede', cls: 'bg-amber-400/10 text-amber-400 ring-1 ring-amber-400/20' },
    rejected: { label: 'Reddedildi', cls: 'bg-red-400/10 text-red-400 ring-1 ring-red-400/20' },
}

export default function MuseumDetail() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState<Tab>('info')

    // Museum
    const { museums, fetchMuseums } = useMuseumStore()
    const museum = museums.find(m => m.id === id)

    // Exhibits
    const { exhibits, fetchExhibits, isLoading: exhibitsLoading } = useExhibitStore()
    const [exhibitDrawerOpen, setExhibitDrawerOpen] = useState(false)
    const [exhibitToEdit, setExhibitToEdit] = useState<Exhibit | null>(null)

    // Tours
    const { tours, fetchTours, isLoading: toursLoading } = useTourStore()
    const [tourDrawerOpen, setTourDrawerOpen] = useState(false)
    const [tourToEdit, setTourToEdit] = useState<Tour | null>(null)

    // Comments (local — all statuses for this museum)
    const { museumComments, fetchCommentsByMuseum, updateCommentStatus, deleteComment, isMuseumCommentsLoading } = useCommentStore()

    // AI Insight
    const [aiInsight, setAiInsight] = useState<string | null>(null)
    const [aiLoading, setAiLoading] = useState(false)

    // Load initial data
    useEffect(() => {
        if (museums.length === 0) fetchMuseums()
    }, [museums.length, fetchMuseums])

    // Load tab specific data
    useEffect(() => {
        if (!id) return
        if (activeTab === 'exhibits') fetchExhibits(id)
        if (activeTab === 'tours') fetchTours(id)
        if (activeTab === 'comments') fetchCommentsByMuseum(id)
    }, [activeTab, id, fetchExhibits, fetchTours, fetchCommentsByMuseum])

    if (!museum) {
        return (
            <div className="flex items-center justify-center py-32">
                <Loader2 size={28} className="animate-spin text-[var(--copper-light)]" />
            </div>
        )
    }

    const openExhibitAdd = () => { setExhibitToEdit(null); setExhibitDrawerOpen(true); }
    const openExhibitEdit = (e: Exhibit) => { setExhibitToEdit(e); setExhibitDrawerOpen(true); }

    const openTourAdd = () => { setTourToEdit(null); setTourDrawerOpen(true); }
    const openTourEdit = (t: Tour) => { setTourToEdit(t); setTourDrawerOpen(true); }

    // Comment stats
    const totalComments = museumComments.length
    const approvedComments = museumComments.filter(c => c.status === 'approved')
    const avgRating = totalComments > 0
        ? (museumComments.reduce((sum, c) => sum + (c.rating || 0), 0) / museumComments.filter(c => c.rating != null && c.rating > 0).length || 0).toFixed(1)
        : '0.0'
    const approvalRate = totalComments > 0
        ? Math.round((approvedComments.length / totalComments) * 100)
        : 0

    const handleAIAnalysis = async () => {
        const texts = approvedComments.map(c => c.content).filter(Boolean)
        if (texts.length === 0) return
        setAiLoading(true)
        setAiInsight(null)
        try {
            const res = await fetch(`${import.meta.env.VITE_AI_BACKEND_URL || 'http://localhost:3001'}/api/ai/analyze-comments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ comments: texts }),
            })
            const data = await res.json()
            if (data.success) {
                setAiInsight(data.insight)
            } else {
                setAiInsight('Analiz yapılamadı: ' + (data.error || 'Bilinmeyen hata'))
            }
        } catch (err: any) {
            setAiInsight('Bağlantı hatası: AI backend\'e ulaşılamadı.')
        } finally {
            setAiLoading(false)
        }
    }

    return (
        <div className="animate-in fade-in duration-500">
            {/* Header / Hero */}
            <div className="relative mb-8 overflow-hidden rounded-3xl border border-[var(--border-glass)] bg-[var(--canvas-glass)]">
                {museum.cover_image_url ? (
                    <div className="absolute inset-0">
                        <img src={museum.cover_image_url} alt={museum.name} className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent" />
                    </div>
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[var(--copper)]/20 to-amber-900/10" />
                )}
                
                <div className="relative flex flex-col items-start p-8 pt-24 sm:p-10 sm:pt-32">
                    <button 
                        onClick={() => navigate('/museums')}
                        className="mb-6 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20"
                    >
                        <ArrowLeft size={14} /> Müzeler
                    </button>
                    
                    <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{museum.name}</h1>
                    {(museum.city || museum.address) && (
                        <div className="mt-3 flex items-center gap-2 text-[13px] text-white/80">
                            <MapPin size={14} className="text-[var(--copper-light)]" />
                            <span>{museum.city}{museum.city && museum.address && ' • '}{museum.address}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="mb-8 flex gap-2 overflow-x-auto border-b border-[var(--border-glass)] pb-px scrollbar-hide">
                {(['info', 'exhibits', 'tours', 'comments'] as Tab[]).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`
                            relative whitespace-nowrap px-4 py-3 text-[13px] font-semibold transition-colors
                            ${activeTab === tab ? 'text-[var(--copper-light)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}
                        `}
                    >
                        {tab === 'info' && 'Genel Bilgiler'}
                        {tab === 'exhibits' && 'Eserler'}
                        {tab === 'tours' && 'Turlar'}
                        {tab === 'comments' && 'Yorumlar'}
                        
                        {activeTab === tab && (
                            <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full bg-gradient-to-r from-[var(--copper)] to-[var(--gold)]" />
                        )}
                    </button>
                ))}
            </div>

            {/* Tab Contents */}
            <div className="min-h-[400px]">
                
                {/* INFO TAB */}
                {activeTab === 'info' && (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="col-span-full lg:col-span-2 space-y-6">
                            <div className="bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                                <h3 className="mb-4 text-[14px] font-semibold text-[var(--text-primary)]">Hakkında</h3>
                                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                                    {museum.description || 'Henüz açıklama eklenmemiş.'}
                                </p>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                                <h3 className="mb-4 text-[14px] font-semibold text-[var(--text-primary)]">Sistem Bilgileri</h3>
                                <dl className="space-y-3 text-[13px]">
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--text-muted)]">Slug URL:</dt>
                                        <dd className="font-medium text-[var(--text-primary)]">{museum.slug}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--text-muted)]">Durum:</dt>
                                        <dd className="font-medium text-[var(--text-primary)]">
                                            {museum.is_active ? (
                                                <span className="flex items-center gap-1 text-emerald-400"><div className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Aktif</span>
                                            ) : (
                                                <span className="flex items-center gap-1 text-red-400"><div className="h-1.5 w-1.5 rounded-full bg-red-400" /> Pasif</span>
                                            )}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--text-muted)]">Oluşturulma:</dt>
                                        <dd className="font-medium text-[var(--text-primary)]">{new Date(museum.created_at).toLocaleDateString('tr-TR')}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>
                    </div>
                )}

                {/* EXHIBITS TAB */}
                {activeTab === 'exhibits' && (
                    <div>
                        <div className="mb-6 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-[var(--text-primary)]">Müzeye Ait Eserler</h2>
                            <button
                                onClick={openExhibitAdd}
                                className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2 text-[12px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.98]"
                            >
                                <Plus size={14} strokeWidth={2} />
                                Yeni Eser
                            </button>
                        </div>
                        
                        {exhibitsLoading ? (
                            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[var(--copper)]" /></div>
                        ) : exhibits.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] py-16">
                                <Frame size={28} className="text-[var(--copper-light)]" />
                                <p className="mt-4 text-[13px] text-[var(--text-secondary)]">Bu müzeye henüz eser eklenmemiş.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                {exhibits.map((exhibit) => (
                                    <div key={exhibit.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 backdrop-blur-xl">
                                        <button 
                                            onClick={() => openExhibitEdit(exhibit)}
                                            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-black/50 text-white opacity-0 backdrop-blur-md transition-all hover:bg-[var(--copper)] group-hover:opacity-100"
                                            title="Eseri Düzenle"
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                        <div className="mb-4 aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-white/[0.02]">
                                            {exhibit.image_url ? (
                                                <img src={exhibit.image_url} alt={exhibit.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center border border-dashed border-[var(--border-glass)]">
                                                    <ImageIcon size={20} className="text-[var(--border-subtle)]" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{exhibit.title}</h3>
                                            {exhibit.era && <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--copper-light)]">{exhibit.era}</p>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        <AddExhibitDrawer open={exhibitDrawerOpen} onClose={() => setExhibitDrawerOpen(false)} preselectedMuseumId={id} exhibitToEdit={exhibitToEdit} />
                    </div>
                )}

                {/* TOURS TAB */}
                {activeTab === 'tours' && (
                    <div>
                        <div className="mb-6 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-[var(--text-primary)]">Müze Turları</h2>
                            <button
                                onClick={openTourAdd}
                                className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-4 py-2 text-[12px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.98]"
                            >
                                <Plus size={14} strokeWidth={2} />
                                Yeni Tur
                            </button>
                        </div>

                        {toursLoading ? (
                            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[var(--copper)]" /></div>
                        ) : tours.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] py-16">
                                <RouteIcon size={28} className="text-[var(--copper-light)]" />
                                <p className="mt-4 text-[13px] text-[var(--text-secondary)]">Bu müzeye henüz tur eklenmemiş.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                {tours.map((tour) => (
                                    <div key={tour.id} className="group relative flex flex-col rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                                        <button 
                                            onClick={() => openTourEdit(tour)}
                                            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-[var(--text-secondary)] opacity-0 backdrop-blur-md transition-all hover:bg-[var(--copper)] hover:text-white group-hover:opacity-100"
                                            title="Turu Düzenle"
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                        <div className="flex items-start justify-between">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--copper)]/10">
                                                <RouteIcon size={18} className="text-[var(--copper-light)]" />
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                {tour.is_default && (
                                                    <span className="flex items-center gap-1 rounded-lg bg-[var(--copper)]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--copper-light)]">
                                                        <Star size={9} strokeWidth={2} /> Varsayılan
                                                    </span>
                                                )}
                                                {tour.estimated_minutes && (
                                                    <span className="flex items-center gap-1 rounded-lg bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                                        <Clock size={10} strokeWidth={2} /> {tour.estimated_minutes} dk
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="mt-4 flex-1">
                                            <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{tour.name}</h3>
                                            {tour.description && <p className="mt-1.5 text-[12px] text-[var(--text-secondary)]">{tour.description}</p>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        <AddTourDrawer open={tourDrawerOpen} onClose={() => setTourDrawerOpen(false)} preselectedMuseumId={id} tourToEdit={tourToEdit} />
                    </div>
                )}

                {/* COMMENTS TAB — Analytics + Comment history */}
                {activeTab === 'comments' && (
                    <div>
                        {/* ── Stat Cards ──────────────────────────────── */}
                        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 backdrop-blur-xl">
                                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    <MessageSquareMore size={14} className="text-[var(--copper-light)]" />
                                    Toplam Yorum
                                </div>
                                <p className="mt-2 text-3xl font-bold text-[var(--text-primary)]">{totalComments}</p>
                            </div>
                            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 backdrop-blur-xl">
                                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    <Star size={14} className="text-amber-400" />
                                    Ortalama Puan
                                </div>
                                <p className="mt-2 text-3xl font-bold text-[var(--text-primary)]">{avgRating} <span className="text-[14px] font-normal text-[var(--text-muted)]">/5</span></p>
                            </div>
                            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 backdrop-blur-xl">
                                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    <BarChart3 size={14} className="text-emerald-400" />
                                    Onaylanma Oranı
                                </div>
                                <p className="mt-2 text-3xl font-bold text-[var(--text-primary)]">{approvalRate}<span className="text-[14px] font-normal text-[var(--text-muted)]">%</span></p>
                            </div>
                        </div>

                        {/* ── AI Insight ─────────────────────────────── */}
                        <div className="mb-6 rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                            <div className="flex items-center justify-between">
                                <h3 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                                    <Sparkles size={16} className="text-amber-400" />
                                    AI Ziyaretçi Analizi
                                </h3>
                                <button
                                    onClick={handleAIAnalysis}
                                    disabled={aiLoading || approvedComments.length === 0}
                                    className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)]/15 to-[var(--gold)]/10 px-4 py-2 text-[12px] font-semibold text-[var(--copper-light)] transition-all hover:from-[var(--copper)]/25 hover:to-[var(--gold)]/15 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    {aiLoading ? <><Loader2 size={14} className="animate-spin" /> Analiz ediliyor...</> : <><Sparkles size={14} /> Analiz Oluştur</>}
                                </button>
                            </div>
                            {approvedComments.length === 0 && (
                                <p className="mt-3 text-[12px] text-[var(--text-muted)]">Analiz için en az 1 onaylı yorum gereklidir.</p>
                            )}
                            {aiInsight && (
                                <div className="mt-4 rounded-xl border border-amber-500/10 bg-amber-500/5 p-4">
                                    <p className="whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-secondary)]">{aiInsight}</p>
                                </div>
                            )}
                        </div>

                        {/* ── Comment List Header ────────────────────── */}
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Yorum Geçmişi</h2>
                            <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                                {museumComments.length} yorum
                            </span>
                        </div>

                        {isMuseumCommentsLoading ? (
                            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[var(--copper)]" /></div>
                        ) : museumComments.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] py-16">
                                <MessageSquareMore size={28} className="text-[var(--text-muted)]" />
                                <p className="mt-4 text-[13px] text-[var(--text-secondary)]">Bu müzeye henüz yorum yapılmamış.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {museumComments.map((comment) => {
                                    const badge = statusBadge[comment.status] ?? statusBadge.pending
                                    return (
                                        <div key={comment.id} className="group rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-5 backdrop-blur-xl transition-all">
                                            <div className="flex items-start gap-4">
                                                {/* Avatar */}
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--copper)]/10 text-[13px] font-bold text-[var(--copper-light)]">
                                                    {(comment.profiles?.full_name || 'U')[0].toUpperCase()}
                                                </div>
                                                {/* Content */}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[14px] font-semibold text-[var(--text-primary)]">{comment.profiles?.full_name || 'Bilinmeyen Kullanıcı'}</span>
                                                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${badge.cls}`}>{badge.label}</span>
                                                        <span className="text-[10px] text-[var(--text-muted)]">{timeAgo(comment.created_at)}</span>
                                                    </div>
                                                    {comment.rating != null && comment.rating > 0 && (
                                                        <div className="mt-1"><StarRating rating={comment.rating} /></div>
                                                    )}
                                                    {comment.content && (
                                                        <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">&quot;{comment.content}&quot;</p>
                                                    )}
                                                </div>
                                                {/* Actions */}
                                                <div className="flex shrink-0 gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                                                    {comment.status === 'pending' && (
                                                        <button 
                                                            onClick={() => updateCommentStatus(comment.id, 'approved')} 
                                                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--copper)]/10 text-[var(--copper-light)] hover:bg-[var(--copper)]/20 hover:scale-105 transition-all"
                                                            title="Onayla"
                                                        >
                                                            <Check size={14} />
                                                        </button>
                                                    )}
                                                    <button 
                                                        onClick={() => deleteComment(comment.id)} 
                                                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.04] text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 hover:scale-105 transition-all"
                                                        title="Sil"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}
                
            </div>
        </div>
    )
}
