import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { moderateCommentStatus } from '../services/aiService'
import type { RealtimeChannel } from '@supabase/supabase-js'

/* ── Types ───────────────────────────────────────── */
export interface Comment {
    id: string
    museum_id: string
    user_id: string | null
    content: string
    rating: number | null
    status: 'pending' | 'approved' | 'rejected'
    created_at: string
    profiles?: { full_name: string } | null
    museums?: { name: string } | null
}

export interface ModerationResult {
    approved: number
    rejected: number
    total: number
}

interface CommentStore {
    pendingComments: Comment[]
    museumComments: Comment[]
    isLoading: boolean
    isMuseumCommentsLoading: boolean
    isAutoModerating: boolean
    error: string | null
    channel: RealtimeChannel | null

    fetchPendingComments: () => Promise<void>
    fetchCommentsByMuseum: (museumId: string) => Promise<void>
    updateCommentStatus: (id: string, status: 'approved' | 'rejected') => Promise<boolean>
    deleteComment: (id: string) => Promise<boolean>
    autoModerateAllPending: () => Promise<void>
    lastModerationResult: ModerationResult | null
    subscribeToComments: () => RealtimeChannel
    unsubscribe: () => void
}

/* ── Store ───────────────────────────────────────── */
export const useCommentStore = create<CommentStore>((set, get) => ({
    pendingComments: [],
    museumComments: [],
    isLoading: false,
    isMuseumCommentsLoading: false,
    isAutoModerating: false,
    error: null,
    channel: null,
    lastModerationResult: null,

    fetchPendingComments: async () => {
        set({ isLoading: true, error: null })
        try {
            // Önce join'siz dene (debug)
            const { data: rawCheck, error: rawErr } = await supabase
                .from('comments')
                .select('*')
                .eq('status', 'pending')

            console.log('[commentStore] Raw pending count:', rawCheck?.length, 'Error:', rawErr)
            if (rawCheck?.length) console.log('[commentStore] First raw comment:', rawCheck[0])

            // Asıl sorgu (join'li)
            const { data, error } = await supabase
                .from('comments')
                .select('*, profiles(full_name), museums(name)')
                .eq('status', 'pending')
                .order('created_at', { ascending: false })

            console.log('[commentStore] Joined pending count:', data?.length, 'Error:', error)

            if (error) {
                console.error('[commentStore] fetch error:', error)
                // Join hatası varsa, join'siz veriyi kullan
                if (rawCheck) {
                    set({ pendingComments: rawCheck as Comment[], isLoading: false })
                    return
                }
                throw error
            }

            set({ pendingComments: (data ?? []) as Comment[], isLoading: false })
        } catch (err: any) {
            set({ error: err.message ?? 'Yorumlar yüklenirken hata oluştu.', isLoading: false })
        }
    },

    fetchCommentsByMuseum: async (museumId: string) => {
        set({ isMuseumCommentsLoading: true, error: null })
        try {
            const { data, error } = await supabase
                .from('comments')
                .select('*, profiles(full_name), museums(name)')
                .eq('museum_id', museumId)
                .order('created_at', { ascending: false })

            if (error) throw error
            set({ museumComments: (data ?? []) as Comment[], isMuseumCommentsLoading: false })
        } catch (err: any) {
            set({ error: err.message ?? 'Yorumlar yüklenirken hata oluştu.', isMuseumCommentsLoading: false })
        }
    },

    updateCommentStatus: async (id: string, status: 'approved' | 'rejected') => {
        try {
            if (status === 'rejected') {
                // ── Ceza Sistemi: Reddedilen yorumun sahibine -20 puan ──
                // Önce yorumun user_id'sini al
                const { data: commentData } = await supabase
                    .from('comments')
                    .select('user_id')
                    .eq('id', id)
                    .single()

                // Yorumu sil
                const { error } = await supabase
                    .from('comments')
                    .delete()
                    .eq('id', id)
                if (error) throw error

                // Kullanıcıya ceza puanı uygula
                if (commentData?.user_id) {
                    await applyPenalty(commentData.user_id, 20)
                }
            } else {
                // Onaylanan yorumun statüsünü güncelle
                const { error } = await supabase
                    .from('comments')
                    .update({ status })
                    .eq('id', id)
                if (error) throw error
            }

            set({ 
                pendingComments: get().pendingComments.filter((c) => c.id !== id),
                museumComments: get().museumComments.filter((c) => c.id !== id),
            })
            return true
        } catch (err: any) {
            set({ error: err.message ?? 'Yorum durumu güncellenirken hata oluştu.' })
            return false
        }
    },

    deleteComment: async (id: string) => {
        try {
            const { error } = await supabase
                .from('comments')
                .delete()
                .eq('id', id)
            if (error) throw error

            set({
                pendingComments: get().pendingComments.filter((c) => c.id !== id),
                museumComments: get().museumComments.filter((c) => c.id !== id),
            })
            return true
        } catch (err: any) {
            set({ error: err.message ?? 'Yorum silinirken hata oluştu.' })
            return false
        }
    },

    autoModerateAllPending: async () => {
        const { pendingComments, updateCommentStatus } = get()
        if (pendingComments.length === 0) return

        set({ isAutoModerating: true })
        console.log(`[AI Moderation] ${pendingComments.length} yorum inceleniyor...`)

        let rejectedCount = 0
        let approvedCount = 0

        for (const comment of [...pendingComments]) {
            try {
                const result = await moderateCommentStatus(comment.content || '')
                console.log(`[AI Moderation] "${comment.content?.slice(0, 30)}..." → ${result}`)
                await updateCommentStatus(comment.id, result)
                
                if (result === 'rejected') rejectedCount++
                else approvedCount++

                // Rate-limit yememek için her işlem sonrası 1.5s bekle
                await new Promise(resolve => setTimeout(resolve, 1500))
            } catch (err: any) {
                console.error(`[AI Moderation] Yorum ${comment.id} işlenemedi:`, err.message)
            }
        }

        set({ 
            isAutoModerating: false,
            lastModerationResult: {
                approved: approvedCount,
                rejected: rejectedCount,
                total: approvedCount + rejectedCount,
            },
        })
        console.log(`[AI Moderation] Tamamlandı! ✅ ${approvedCount} onaylandı, ❌ ${rejectedCount} reddedildi (ceza uygulandı)`)
    },

    subscribeToComments: () => {
        // Önceki aboneliği temizle
        const existing = get().channel
        if (existing) existing.unsubscribe()

        const channel = supabase
            .channel('realtime:comments')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'comments' },
                async (payload) => {
                    const newRow = payload.new as any
                    if (newRow.status !== 'pending') return

                    // Yeni yorumun profil ve müze bilgilerini çek
                    const { data } = await supabase
                        .from('comments')
                        .select('*, profiles(full_name), museums(name)')
                        .eq('id', newRow.id)
                        .single()

                    if (data) {
                        const { pendingComments } = get()
                        set({ pendingComments: [data as Comment, ...pendingComments] })
                        console.log('🔴 Canlı: Yeni bekleyen yorum eklendi!')
                    }
                },
            )
            .subscribe()

        set({ channel })
        return channel
    },

    unsubscribe: () => {
        const { channel } = get()
        if (channel) {
            channel.unsubscribe()
            set({ channel: null })
        }
    },
}))

/* ── Ceza Uygulama Fonksiyonu ───────────────────── */
async function applyPenalty(userId: string, amount: number): Promise<void> {
    try {
        // Kullanıcının mevcut puanını çek
        const { data: profile, error: fetchError } = await supabase
            .from('profiles')
            .select('total_points')
            .eq('id', userId)
            .single()

        if (fetchError || !profile) {
            console.error('[Penalty] Kullanıcı profili bulunamadı:', userId)
            return
        }

        // Yeni puanı hesapla (0'ın altına düşmesin)
        const currentPoints = profile.total_points ?? 0
        const newPoints = Math.max(0, currentPoints - amount)

        const { error: updateError } = await supabase
            .from('profiles')
            .update({ total_points: newPoints })
            .eq('id', userId)

        if (updateError) {
            console.error('[Penalty] Puan güncelleme hatası:', updateError.message)
            return
        }

        console.log(`🔻 Ceza uygulandı: ${userId} → ${currentPoints} - ${amount} = ${newPoints} puan`)
    } catch (err: any) {
        console.error('[Penalty] Hata:', err.message)
    }
}
