import { create } from 'zustand'
import { supabase } from '../lib/supabase'

/* ── Types ───────────────────────────────────────── */
export interface AudioFile {
    id: string
    exhibit_id: string
    language: string
    title: string | null
    audio_url: string
    duration_seconds: number | null
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface NewAudioData {
    exhibit_id: string
    language: string
    title?: string
    audio_url: string
    duration_seconds?: number
}

interface AudioStore {
    audioFiles: AudioFile[]
    isLoading: boolean
    error: string | null

    fetchAudioFiles: (exhibitId: string) => Promise<void>
    addAudioFile: (data: NewAudioData) => Promise<AudioFile | null>
}

/* ── Store ───────────────────────────────────────── */
export const useAudioStore = create<AudioStore>((set, get) => ({
    audioFiles: [],
    isLoading: false,
    error: null,

    fetchAudioFiles: async (exhibitId: string) => {
        set({ isLoading: true, error: null })
        try {
            const { data, error } = await supabase
                .from('audio_files')
                .select('*')
                .eq('exhibit_id', exhibitId)
                .order('language', { ascending: true })

            if (error) throw error
            set({ audioFiles: data as AudioFile[], isLoading: false })
        } catch (err: any) {
            set({ error: err.message ?? 'Ses dosyaları yüklenirken hata oluştu.', isLoading: false })
        }
    },

    addAudioFile: async (audioData: NewAudioData) => {
        set({ error: null })
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

            const { data, error } = await supabase
                .from('audio_files')
                .insert([{
                    exhibit_id: audioData.exhibit_id,
                    language: audioData.language,
                    title: audioData.title || null,
                    audio_url: audioData.audio_url,
                    duration_seconds: audioData.duration_seconds ?? null,
                    is_active: true,
                }])
                .select()
                .single()

            if (error) throw error

            const audio = data as AudioFile
            set({ audioFiles: [...get().audioFiles, audio] })
            return audio
        } catch (err: any) {
            set({ error: err.message ?? 'Ses dosyası eklenirken hata oluştu.' })
            return null
        }
    },
}))
