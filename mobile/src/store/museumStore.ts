import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Museum } from '../types';

interface MuseumState {
    museums: Museum[];
    isLoading: boolean;
    error: string | null;
    fetchMuseums: () => Promise<void>;
}

export const useMuseumStore = create<MuseumState>((set) => ({
    museums: [],
    isLoading: false,
    error: null,

    fetchMuseums: async () => {
        set({ isLoading: true, error: null });

        try {
            const { data, error } = await supabase
                .from('museums')
                .select('*')
                .order('name', { ascending: true });

            if (error) throw error;

            set({ museums: data as Museum[], isLoading: false });
        } catch (err: any) {
            set({
                error: err.message || 'Müzeler yüklenirken bir hata oluştu.',
                isLoading: false,
            });
        }
    },
}));
