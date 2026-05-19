import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { Building2, Loader2, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
    const { signIn, error: storeError, clearError } = useAuthStore()
    const navigate = useNavigate()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [localError, setLocalError] = useState<string | null>(null)

    const displayError = localError || storeError

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLocalError(null)
        clearError()
        setLoading(true)

        try {
            const success = await signIn(email, password)
            if (success) {
                navigate('/', { replace: true })
            } else {
                // Error will be shown from storeError
                setLoading(false)
            }
        } catch {
            setLocalError('Beklenmeyen bir hata oluştu.')
            setLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#030303] gallery-texture">
            {/* Ambient glow */}
            <div className="pointer-events-none fixed inset-0">
                <div className="absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--copper)] opacity-[0.03] blur-[120px]" />
                <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-[var(--gold)] opacity-[0.02] blur-[100px]" />
            </div>

            {/* Login Card */}
            <div className="relative z-10 w-full max-w-sm">
                {/* Brand */}
                <div className="mb-8 flex flex-col items-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--copper)] to-[var(--gold)] shadow-lg shadow-[var(--copper-glow)]">
                        <Building2 size={22} strokeWidth={2} className="text-white" />
                    </div>
                    <h1 className="mt-4 text-xl font-bold tracking-tight text-white">Müze Rehberi</h1>
                    <p className="mt-1 text-[13px] text-zinc-500">Yönetim Paneline Giriş Yapın</p>
                </div>

                {/* Card */}
                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-[var(--border-glass)] bg-white/[0.03] p-8 backdrop-blur-2xl"
                >
                    {/* Error Alert */}
                    {displayError && (
                        <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-[12px] text-red-400">
                            {displayError}
                        </div>
                    )}

                    {/* Email */}
                    <div className="mb-4">
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                            E-Posta
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@muze.com"
                            required
                            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-[13px] text-white placeholder-zinc-600 outline-none transition-all focus:border-[var(--copper)]/40 focus:ring-1 focus:ring-[var(--copper)]/20"
                        />
                    </div>

                    {/* Password */}
                    <div className="mb-6">
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                            Şifre
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 pr-11 text-[13px] text-white placeholder-zinc-600 outline-none transition-all focus:border-[var(--copper)]/40 focus:ring-1 focus:ring-[var(--copper)]/20"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 transition-colors hover:text-zinc-400"
                            >
                                {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                            </button>
                        </div>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 py-3 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Giriş yapılıyor...
                            </>
                        ) : (
                            'Giriş Yap'
                        )}
                    </button>
                </form>

                {/* Footer */}
                <p className="mt-6 text-center text-[11px] text-zinc-600">
                    Sesli Müze Rehberi © 2026
                </p>
            </div>
        </div>
    )
}
