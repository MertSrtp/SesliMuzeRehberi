import { create } from 'zustand'
import { supabase } from '../lib/supabase'

/* ── Types ───────────────────────────────────────── */
export interface Museum {
    id: string
    admin_id: string | null
    name: string
    slug: string
    description: string | null
    city: string | null
    address: string | null
    cover_image_url: string | null
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface NewMuseumData {
    name: string
    slug: string
    description?: string
    city?: string
    address?: string
    cover_image_url?: string
}

interface MuseumStore {
    museums: Museum[]
    isLoading: boolean
    error: string | null

    fetchMuseums: () => Promise<void>
    addMuseum: (data: NewMuseumData) => Promise<Museum | null>
}

/* ── Store ───────────────────────────────────────── */
export const useMuseumStore = create<MuseumStore>((set, get) => ({
    museums: [],
    isLoading: false,
    error: null,

    fetchMuseums: async () => {
        set({ isLoading: true, error: null })
        try {
            const { data, error } = await supabase
                .from('museums')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            set({ museums: data as Museum[], isLoading: false })
        } catch (err: any) {
            set({ error: err.message ?? 'Müzeler yüklenirken hata oluştu.', isLoading: false })
        }
    },

    addMuseum: async (museumData: NewMuseumData) => {
        set({ error: null })
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

            const { data, error } = await supabase
                .from('museums')
                .insert([{
                    admin_id: user.id,
                    name: museumData.name,
                    slug: museumData.slug,
                    description: museumData.description || null,
                    city: museumData.city || null,
                    address: museumData.address || null,
                    cover_image_url: museumData.cover_image_url || null,
                    is_active: true,
                }])
                .select()
                .single()

            if (error) throw error

            // Prepend to list
            const museum = data as Museum
            set({ museums: [museum, ...get().museums] })
            return museum
        } catch (err: any) {
            set({ error: err.message ?? 'Müze eklenirken hata oluştu.' })
            return null
        }
    },
}))
