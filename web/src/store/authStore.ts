import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import type { Session, User } from '@supabase/supabase-js'

/* ── Types ───────────────────────────────────────── */
export interface Profile {
    id: string
    email: string | null
    role: string | null
    full_name: string | null
}

interface AuthState {
    session: Session | null
    user: User | null
    profile: Profile | null
    isLoading: boolean
    error: string | null
}

interface AuthActions {
    initializeAuth: () => (() => void)
    signIn: (email: string, password: string) => Promise<boolean>
    signOut: () => Promise<void>
    clearError: () => void
}

type AuthStore = AuthState & AuthActions

/* ── Profile helper (never throws) ───────────────── */
async function safeFetchProfile(userId: string): Promise<Profile | null> {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, email, role, full_name')
            .eq('id', userId)
            .single()
        if (error) {
            console.warn('[Auth] Profile fetch failed:', error.message)
            return null
        }
        return data as Profile
    } catch (e) {
        console.warn('[Auth] Profile fetch exception:', e)
        return null
    }
}

/* ── Store ───────────────────────────────────────── */
export const useAuthStore = create<AuthStore>((set) => ({
    // ── Initial state ──
    session: null,
    user: null,
    profile: null,
    isLoading: true,
    error: null,

    // ── Initialize: called ONCE on app mount ──
    initializeAuth: () => {
        let resolved = false

        // Safety net: if Supabase never responds, stop loading after 4s
        const timeout = setTimeout(() => {
            if (!resolved) {
                resolved = true
                console.warn('[Auth] Init timeout — falling through to login')
                set({ isLoading: false })
            }
        }, 4000)

        // Check existing session
        supabase.auth.getSession()
            .then(async ({ data }) => {
                if (resolved) return // timeout already fired
                resolved = true
                clearTimeout(timeout)

                const session = data.session
                const user = session?.user ?? null
                let profile: Profile | null = null
                if (user) profile = await safeFetchProfile(user.id)

                set({ session, user, profile, isLoading: false })
            })
            .catch((err) => {
                if (resolved) return
                resolved = true
                clearTimeout(timeout)
                console.error('[Auth] getSession error:', err)
                set({ session: null, user: null, profile: null, isLoading: false })
            })

        // Listen for future auth changes (sign-in, sign-out, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                const user = session?.user ?? null
                set({ session, user })
                // Profile fetch in background — never blocks
                if (user) {
                    const profile = await safeFetchProfile(user.id)
                    set({ profile })
                } else {
                    set({ profile: null })
                }
            }
        )

        return () => {
            clearTimeout(timeout)
            subscription.unsubscribe()
        }
    },

    // ── Sign in ──
    signIn: async (email, password) => {
        set({ error: null })
        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password })

            if (error) {
                set({ error: error.message })
                return false
            }

            // Write session to state SYNCHRONOUSLY — no awaiting profile here
            const session = data.session
            const user = session?.user ?? null
            set({ session, user, error: null })

            // Profile in background
            if (user) {
                safeFetchProfile(user.id).then((profile) => set({ profile }))
            }

            return true
        } catch (err: any) {
            set({ error: err.message ?? 'Giriş yapılırken hata oluştu.' })
            return false
        }
    },

    // ── Sign out ──
    signOut: async () => {
        try {
            await supabase.auth.signOut()
        } catch (e) {
            console.warn('[Auth] signOut error:', e)
        } finally {
            set({ session: null, user: null, profile: null, error: null })
        }
    },

    clearError: () => set({ error: null }),
}))
