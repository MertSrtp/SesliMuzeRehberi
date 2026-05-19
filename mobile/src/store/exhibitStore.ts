import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Exhibit } from '../types';

interface ExhibitState {
    exhibits: Exhibit[];
    isLoading: boolean;
    error: string | null;
    fetchExhibitsByMuseum: (museumId: string) => Promise<void>;
}

export const useExhibitStore = create<ExhibitState>((set) => ({
    exhibits: [],
    isLoading: false,
    error: null,

    fetchExhibitsByMuseum: async (museumId: string) => {
        set({ isLoading: true, error: null, exhibits: [] });

        try {
            const { data, error } = await supabase
                .from('exhibits')
                .select('*')
                .eq('museum_id', museumId)
                .order('order_index', { ascending: true });

            if (error) throw error;

            set({ exhibits: data as Exhibit[], isLoading: false });
        } catch (err: any) {
            set({
                error: err.message || 'Eserler yüklenirken bir hata oluştu.',
                isLoading: false,
            });
        }
    },
}));
