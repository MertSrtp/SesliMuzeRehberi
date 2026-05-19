import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export interface ApprovedComment {
    id: string;
    user_id: string | null;
    museum_id: string;
    rating: number;
    content: string;
    status: 'approved';
    created_at: string;
    profiles?: { full_name: string } | null;
}

interface CommentState {
    isSubmitting: boolean;
    error: string | null;

    approvedComments: ApprovedComment[];
    isLoadingApproved: boolean;

    submitComment: (
        museumId: string,
        rating: number,
        text: string,
        userId: string,
    ) => Promise<boolean>;

    fetchApprovedComments: (museumId: string) => Promise<void>;
}

export const useCommentStore = create<CommentState>((set) => ({
    isSubmitting: false,
    error: null,
    approvedComments: [],
    isLoadingApproved: false,

    submitComment: async (
        museumId: string,
        rating: number,
        text: string,
        userId: string,
    ) => {
        set({ isSubmitting: true, error: null });

        try {
            const { error } = await supabase.from('comments').insert({
                museum_id: museumId,
                rating,
                content: text.trim(),
                user_id: userId,
                status: 'pending',
            });

            if (error) {
                console.error('Yorum kayıt hatası:', error.message, error.details);
                throw error;
            }

            set({ isSubmitting: false });
            return true;
        } catch (err: any) {
            console.error('Yorum gönderim hatası:', err.message);
            set({
                error: err.message || 'Yorum gönderilirken hata oluştu.',
                isSubmitting: false,
            });
            return false;
        }
    },

    fetchApprovedComments: async (museumId: string) => {
        set({ isLoadingApproved: true, error: null });
        try {
            const { data, error } = await supabase
                .from('comments')
                .select('*, profiles(full_name)')
                .eq('museum_id', museumId)
                .eq('status', 'approved')
                .order('created_at', { ascending: false });

            if (error) throw error;

            set({
                approvedComments: (data ?? []) as ApprovedComment[],
                isLoadingApproved: false,
            });
        } catch (err: any) {
            console.error('Onaylı yorumlar alınamadı:', err.message);
            set({
                error: err.message || 'Yorumlar yüklenirken hata oluştu.',
                isLoadingApproved: false,
            });
        }
    },
}));
