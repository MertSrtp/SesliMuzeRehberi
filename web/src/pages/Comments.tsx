import { useEffect, useState } from 'react'
import {
    Loader2,
    Check,
    X,
    Star,
    MessageSquare,
    Sparkles,
} from 'lucide-react'
import { useCommentStore } from '../store/commentStore'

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

/* ── Star Rating Display ──────────────────────────── */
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

export default function CommentsPage() {
    const { pendingComments, isLoading, isAutoModerating, error, fetchPendingComments, updateCommentStatus, autoModerateAllPending, lastModerationResult, subscribeToComments, unsubscribe } = useCommentStore()
    const [toast, setToast] = useState<string | null>(null)

    useEffect(() => {
        fetchPendingComments()
        subscribeToComments()

        return () => {
            unsubscribe()
        }
    }, [fetchPendingComments, subscribeToComments, unsubscribe])

    const handleAIModeration = async () => {
        await autoModerateAllPending()
        
        const result = useCommentStore.getState().lastModerationResult
        if (result) {
            const parts: string[] = []
            if (result.approved > 0) parts.push(`✅ ${result.approved} onaylandı`)
            if (result.rejected > 0) parts.push(`❌ ${result.rejected} reddedildi (-${result.rejected * 20} puan ceza)`)
            setToast(`✨ AI Moderasyon tamamlandı! ${parts.join(', ')}`)
        } else {
            setToast('✨ Bekleyen tüm yorumlar yapay zeka tarafından filtrelendi!')
        }
        setTimeout(() => setToast(null), 5000)
    }

    return (
        <div>
            {/* ── Toast ───────────────────────────────────── */}
            {toast && (
                <div className="fixed right-6 top-6 z-50 animate-[slideIn_0.3s_ease-out] rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-5 py-3 text-[13px] font-medium text-emerald-400 shadow-2xl backdrop-blur-xl">
                    {toast}
                </div>
            )}

            {/* ── Header ─────────────────────────────────── */}
            <div className="mb-8 flex items-start justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Yorum Moderasyonu</h1>
                    <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-[var(--text-secondary)]">
                        Bekleyen kullanıcı yorumlarını inceleyin, onaylayın veya reddedin.
                    </p>
                </div>
                {pendingComments.length > 0 && (
                    <button
                        onClick={handleAIModeration}
                        disabled={isAutoModerating}
                        className="group flex items-center gap-2 rounded-xl border border-[var(--copper)]/20 bg-gradient-to-r from-[var(--copper)]/10 to-[var(--gold)]/5 px-5 py-2.5 text-[13px] font-semibold text-[var(--copper-light)] transition-all hover:border-[var(--copper)]/40 hover:shadow-lg hover:shadow-[var(--copper)]/10 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isAutoModerating ? (
                            <>
                                <Loader2 size={16} strokeWidth={2} className="animate-spin" />
                                Robotik Gözler İnceliyor...
                            </>
                        ) : (
                            <>
                                <Sparkles size={16} strokeWidth={2} className="transition-transform group-hover:rotate-12" />
                                ✨ AI Moderasyonu Başlat
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* ── Error ──────────────────────────────── */}
            {error && (
                <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-[13px] text-red-400">{error}</div>
            )}

            {/* ── Loading ────────────────────────────── */}
            {isLoading && (
                <div className="flex items-center justify-center py-32">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 size={28} strokeWidth={1.5} className="animate-spin text-[var(--copper-light)]" />
                        <p className="text-[13px] text-[var(--text-muted)]">Yorumlar yükleniyor...</p>
                    </div>
                </div>
            )}

            {/* ── Empty ──────────────────────────────── */}
            {!isLoading && !error && pendingComments.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] bg-[var(--canvas-glass)] py-24 backdrop-blur-xl">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10">
                        <Check size={28} strokeWidth={1.5} className="text-emerald-400" />
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold text-[var(--text-primary)]">Tüm yorumlar işlendi!</h3>
                    <p className="mt-1.5 max-w-xs text-center text-[13px] text-[var(--text-secondary)]">
                        Bekleyen yorum bulunmuyor. Yeni yorumlar geldiğinde burada görünecek.
                    </p>
                </div>
            )}

            {/* ── Comment Cards ──────────────────────── */}
            {!isLoading && pendingComments.length > 0 && (
                <div className="space-y-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {pendingComments.length} yorum bekliyor
                    </p>

                    {pendingComments.map((comment) => {
                        const userName = comment.profiles?.full_name || 'Bilinmeyen Kullanıcı'
                        const museumName = comment.museums?.name || 'Bilinmeyen Müze'

                        return (
                            <div
                                key={comment.id}
                                className="bento-card group rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl transition-all"
                            >
                                <div className="flex items-start gap-4">
                                    {/* Avatar */}
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--copper)]/10 text-[13px] font-bold text-[var(--copper-light)]">
                                        {userName[0].toUpperCase()}
                                    </div>

                                    {/* Content */}
                                    <div className="min-w-0 flex-1">
                                        {/* User name + time */}
                                        <div className="flex items-center gap-2">
                                            <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                                                {userName}
                                            </span>
                                            <span className="text-[10px] text-[var(--text-muted)]">{timeAgo(comment.created_at)}</span>
                                        </div>

                                        {/* Museum name + Star rating */}
                                        <div className="mt-1.5 flex items-center gap-3">
                                            <span className="rounded-lg bg-[var(--copper)]/8 px-2 py-0.5 text-[11px] font-medium text-[var(--copper-light)]">
                                                🏛️ {museumName}
                                            </span>
                                            {comment.rating != null && comment.rating > 0 && (
                                                <StarRating rating={comment.rating} />
                                            )}
                                        </div>

                                        {/* Comment text */}
                                        {comment.content && (
                                            <div className="mt-3 flex items-start gap-2">
                                                <MessageSquare size={14} strokeWidth={1.5} className="mt-0.5 shrink-0 text-white/20" />
                                                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                                                    &quot;{comment.content}&quot;
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Action buttons */}
                                    <div className="flex shrink-0 gap-2">
                                        <button
                                            onClick={() => updateCommentStatus(comment.id, 'approved')}
                                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--copper)]/10 text-[var(--copper-light)] transition-all hover:bg-[var(--copper)]/20 hover:scale-105 active:scale-95"
                                            title="Onayla"
                                        >
                                            <Check size={16} strokeWidth={2} />
                                        </button>
                                        <button
                                            onClick={() => updateCommentStatus(comment.id, 'rejected')}
                                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] text-[var(--text-muted)] transition-all hover:bg-red-500/10 hover:text-red-400 hover:scale-105 active:scale-95"
                                            title="Reddet"
                                        >
                                            <X size={16} strokeWidth={2} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
