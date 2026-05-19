import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import type { RealtimeChannel } from '@supabase/supabase-js'

/* ── Types ───────────────────────────────────────── */
export interface DashStats {
    museums: number
    exhibits: number
    tours: number
    pendingComments: number
    audioFiles: number
    totalListens: number
}

interface DashboardStore {
    stats: DashStats
    loading: boolean
    channel: RealtimeChannel | null

    fetchStats: () => Promise<void>
    subscribeToDashboard: () => RealtimeChannel
    unsubscribe: () => void
}

/* ── Store ───────────────────────────────────────── */
export const useDashboardStore = create<DashboardStore>((set, get) => ({
    stats: { museums: 0, exhibits: 0, tours: 0, pendingComments: 0, audioFiles: 0, totalListens: 0 },
    loading: true,
    channel: null,

    fetchStats: async () => {
        set({ loading: true })
        try {
            const [musRes, exRes, tourRes, comRes, audRes, listenRes] = await Promise.allSettled([
                supabase.from('museums').select('id', { count: 'exact', head: true }),
                supabase.from('exhibits').select('id', { count: 'exact', head: true }),
                supabase.from('tours').select('id', { count: 'exact', head: true }),
                supabase.from('comments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
                supabase.from('audio_files').select('id', { count: 'exact', head: true }),
                supabase.from('user_progress').select('id', { count: 'exact', head: true }),
            ])
            set({
                stats: {
                    museums: musRes.status === 'fulfilled' ? (musRes.value.count ?? 0) : 0,
                    exhibits: exRes.status === 'fulfilled' ? (exRes.value.count ?? 0) : 0,
                    tours: tourRes.status === 'fulfilled' ? (tourRes.value.count ?? 0) : 0,
                    pendingComments: comRes.status === 'fulfilled' ? (comRes.value.count ?? 0) : 0,
                    audioFiles: audRes.status === 'fulfilled' ? (audRes.value.count ?? 0) : 0,
                    totalListens: listenRes.status === 'fulfilled' ? (listenRes.value.count ?? 0) : 0,
                },
                loading: false,
            })
        } catch (e) {
            console.warn('[dashboardStore] fetch error:', e)
            set({ loading: false })
        }
    },

    subscribeToDashboard: () => {
        // Önceki aboneliği temizle
        const existing = get().channel
        if (existing) existing.unsubscribe()

        const channel = supabase
            .channel('realtime:user_progress')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'user_progress' },
                (_payload) => {
                    const { stats } = get()
                    set({ stats: { ...stats, totalListens: stats.totalListens + 1 } })
                    console.log('🔴 Canlı: Yeni dinleme kaydı!')
                },
            )
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'comments' },
                (_payload) => {
                    const { stats } = get()
                    set({ stats: { ...stats, pendingComments: stats.pendingComments + 1 } })
                    console.log('🔴 Canlı: Yeni yorum!')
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
