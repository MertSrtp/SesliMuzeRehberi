import { create } from 'zustand'
import { supabase } from '../lib/supabase'

/* ── Types ───────────────────────────────────────── */
export interface Tour {
    id: string
    museum_id: string
    name: string
    description: string | null
    estimated_minutes: number | null
    is_default: boolean
    created_at: string
    updated_at: string
}

export interface NewTourData {
    museum_id: string
    name: string
    description?: string
    estimated_minutes?: number
    is_default?: boolean
}

interface TourStore {
    tours: Tour[]
    isLoading: boolean
    error: string | null

    fetchTours: (museumId?: string) => Promise<void>
    addTour: (data: NewTourData) => Promise<Tour | null>
    updateTour: (id: string, data: Partial<NewTourData>) => Promise<Tour | null>
}

/* ── Store ───────────────────────────────────────── */
export const useTourStore = create<TourStore>((set, get) => ({
    tours: [],
    isLoading: false,
    error: null,

    fetchTours: async (museumId?: string) => {
        set({ isLoading: true, error: null })
        try {
            let query = supabase
                .from('tours')
                .select('*')
                .order('created_at', { ascending: false })

            if (museumId) {
                query = query.eq('museum_id', museumId)
            }

            const { data, error } = await query
            if (error) throw error
            set({ tours: data as Tour[], isLoading: false })
        } catch (err: any) {
            set({ error: err.message ?? 'Turlar yüklenirken hata oluştu.', isLoading: false })
        }
    },

    addTour: async (tourData: NewTourData) => {
        set({ error: null })
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

            const { data, error } = await supabase
                .from('tours')
                .insert([{
                    museum_id: tourData.museum_id,
                    name: tourData.name,
                    description: tourData.description || null,
                    estimated_minutes: tourData.estimated_minutes ?? null,
                    is_default: tourData.is_default ?? false,
                }])
                .select()
                .single()

            if (error) throw error

            const tour = data as Tour
            set({ tours: [tour, ...get().tours] })
            return tour
        } catch (err: any) {
            set({ error: err.message ?? 'Tur eklenirken hata oluştu.' })
            return null
        }
    },

    updateTour: async (id: string, tourData: Partial<NewTourData>) => {
        set({ error: null })
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

            const updatePayload: any = {}
            if (tourData.museum_id !== undefined) updatePayload.museum_id = tourData.museum_id
            if (tourData.name !== undefined) updatePayload.name = tourData.name
            if (tourData.description !== undefined) updatePayload.description = tourData.description || null
            if (tourData.estimated_minutes !== undefined) updatePayload.estimated_minutes = tourData.estimated_minutes ?? null
            if (tourData.is_default !== undefined) updatePayload.is_default = tourData.is_default ?? false

            const { data, error } = await supabase
                .from('tours')
                .update(updatePayload)
                .eq('id', id)
                .select()
                .single()

            if (error) throw error

            const tour = data as Tour
            set({ tours: get().tours.map(t => t.id === id ? tour : t) })
            return tour
        } catch (err: any) {
            set({ error: err.message ?? 'Tur güncellenirken hata oluştu.' })
            return null
        }
    },
}))
