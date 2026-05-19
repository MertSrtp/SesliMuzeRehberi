import { create } from 'zustand'
import { supabase } from '../lib/supabase'

/* ── Types ───────────────────────────────────────── */
export interface Exhibit {
    id: string
    museum_id: string
    title: string
    description: string | null
    image_url: string | null
    long_text: string | null
    era: string | null
    order_index: number
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface NewExhibitData {
    museum_id: string
    title: string
    description?: string
    image_url?: string
    era?: string
    order_index?: number
    long_text?: string
}

interface ExhibitStore {
    exhibits: Exhibit[]
    isLoading: boolean
    error: string | null

    fetchExhibits: (museumId?: string) => Promise<void>
    addExhibit: (data: NewExhibitData) => Promise<Exhibit | null>
    updateExhibit: (id: string, data: Partial<NewExhibitData>) => Promise<Exhibit | null>
}

/* ── Store ───────────────────────────────────────── */
export const useExhibitStore = create<ExhibitStore>((set, get) => ({
    exhibits: [],
    isLoading: false,
    error: null,

    fetchExhibits: async (museumId?: string) => {
        set({ isLoading: true, error: null })
        try {
            let query = supabase
                .from('exhibits')
                .select('*')
                .order('order_index', { ascending: true })

            if (museumId) {
                query = query.eq('museum_id', museumId)
            }

            const { data, error } = await query

            if (error) throw error
            set({ exhibits: data as Exhibit[], isLoading: false })
        } catch (err: any) {
            set({ error: err.message ?? 'Eserler yüklenirken hata oluştu.', isLoading: false })
        }
    },

    addExhibit: async (exhibitData: NewExhibitData) => {
        set({ error: null })
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

            const { data, error } = await supabase
                .from('exhibits')
                .insert([{
                    museum_id: exhibitData.museum_id,
                    title: exhibitData.title,
                    description: exhibitData.description || null,
                    image_url: exhibitData.image_url || null,
                    era: exhibitData.era || null,
                    order_index: exhibitData.order_index ?? 0,
                    long_text: exhibitData.long_text || null,
                    is_active: true,
                }])
                .select()
                .single()

            if (error) throw error

            const exhibit = data as Exhibit
            set({ exhibits: [...get().exhibits, exhibit] })
            return exhibit
        } catch (err: any) {
            set({ error: err.message ?? 'Eser eklenirken hata oluştu.' })
            return null
        }
    },

    updateExhibit: async (id: string, exhibitData: Partial<NewExhibitData>) => {
        set({ error: null })
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

            const updatePayload: any = {}
            if (exhibitData.museum_id !== undefined) updatePayload.museum_id = exhibitData.museum_id
            if (exhibitData.title !== undefined) updatePayload.title = exhibitData.title
            if (exhibitData.description !== undefined) updatePayload.description = exhibitData.description || null
            if (exhibitData.image_url !== undefined) updatePayload.image_url = exhibitData.image_url || null
            if (exhibitData.era !== undefined) updatePayload.era = exhibitData.era || null
            if (exhibitData.order_index !== undefined) updatePayload.order_index = exhibitData.order_index
            if (exhibitData.long_text !== undefined) updatePayload.long_text = exhibitData.long_text || null

            const { data, error } = await supabase
                .from('exhibits')
                .update(updatePayload)
                .eq('id', id)
                .select()
                .single()

            if (error) throw error

            const exhibit = data as Exhibit
            set({ exhibits: get().exhibits.map(e => e.id === id ? exhibit : e) })
            return exhibit
        } catch (err: any) {
            set({ error: err.message ?? 'Eser güncellenirken hata oluştu.' })
            return null
        }
    },
}))
