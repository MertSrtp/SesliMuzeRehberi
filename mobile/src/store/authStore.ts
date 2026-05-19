import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

interface AuthState {
    user: User | null;
    session: Session | null;
    isLoading: boolean;
    error: string | null;

    initialize: () => void;
    signIn: (email: string, password: string) => Promise<boolean>;
    signUp: (email: string, password: string, fullName: string) => Promise<'success' | 'confirm' | false>;
    signOut: () => Promise<void>;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    session: null,
    isLoading: true,
    error: null,

    initialize: () => {
        // Mevcut oturumu kontrol et
        supabase.auth.getSession().then(({ data: { session } }) => {
            set({
                session,
                user: session?.user ?? null,
                isLoading: false,
            });
        });

        // Oturum değişikliklerini dinle
        supabase.auth.onAuthStateChange((_event, session) => {
            set({
                session,
                user: session?.user ?? null,
                isLoading: false,
            });
        });
    },

    signIn: async (email: string, password: string) => {
        set({ isLoading: true, error: null });

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

            if (error) throw error;

            set({
                user: data.user,
                session: data.session,
                isLoading: false,
            });

            return true;
        } catch (err: any) {
            set({
                error: err.message || 'Giriş yapılırken bir hata oluştu.',
                isLoading: false,
            });
            return false;
        }
    },

    signUp: async (email: string, password: string, fullName: string) => {
        set({ isLoading: true, error: null });

        try {
            const { data, error } = await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: {
                    data: {
                        full_name: fullName.trim(),
                    },
                },
            });

            if (error) throw error;

            // Profili oluştur (profiles tablosuna kaydet)
            if (data.user) {
                const profileData = {
                    id: data.user.id,
                    email: email.trim(),
                    full_name: fullName.trim(),
                    role: 'visitor',
                    total_points: 0,
                };

                // Önce upsert dene
                const { error: upsertError } = await supabase
                    .from('profiles')
                    .upsert(profileData, { onConflict: 'id' });

                if (upsertError) {
                    console.warn('Profil upsert hatası:', upsertError.message);
                    // Upsert başarısız olduysa insert dene
                    const { error: insertError } = await supabase
                        .from('profiles')
                        .insert(profileData);

                    if (insertError) {
                        console.error('Profil insert hatası:', insertError.message);
                        // Profil kaydedilemese bile auth devam etsin
                    }
                }
            }

            // Email onayı gerekiyorsa session null döner
            if (!data.session) {
                set({ isLoading: false });
                return 'confirm';
            }

            set({
                user: data.user,
                session: data.session,
                isLoading: false,
            });

            return 'success';
        } catch (err: any) {
            set({
                error: err.message || 'Kayıt olurken bir hata oluştu.',
                isLoading: false,
            });
            return false;
        }
    },

    signOut: async () => {
        set({ isLoading: true });

        try {
            await supabase.auth.signOut();
            set({ user: null, session: null, isLoading: false });
        } catch (err: any) {
            set({ isLoading: false });
        }
    },

    clearError: () => set({ error: null }),
}));
