import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    User,
    Moon,
    Sun,
    LogOut,
    Save,
    Shield,
    Mail,
    AlertTriangle,
    Loader2,
    Check,
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'

export default function SettingsPage() {
    const { profile, user, signOut } = useAuthStore()
    const navigate = useNavigate()

    const [fullName, setFullName] = useState(profile?.full_name || '')
    const [email] = useState(user?.email || '')
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)
    const [darkMode, setDarkMode] = useState(true)

    useEffect(() => {
        if (profile?.full_name) setFullName(profile.full_name)
    }, [profile])

    const handleSave = async () => {
        if (!user?.id) return
        setSaving(true)
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ full_name: fullName })
                .eq('id', user.id)
            if (error) throw error
            setSaved(true)
            setTimeout(() => setSaved(false), 2000)
        } catch (err) {
            console.error('Kaydetme hatası:', err)
        } finally {
            setSaving(false)
        }
    }

    const handleSignOut = async () => {
        await signOut()
        navigate('/login', { replace: true })
    }

    const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Admin'
    const initials = displayName.slice(0, 2).toUpperCase()
    const role = profile?.role === 'super_admin' ? 'Süper Admin' : 'Küratör'

    return (
        <div className="mx-auto max-w-2xl">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Ayarlar</h1>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                    Hesap bilgilerinizi yönetin ve tercihlerinizi özelleştirin.
                </p>
            </div>

            {/* ── Section 1: Profil Bilgileri ── */}
            <div className="bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                <div className="flex items-center gap-3 mb-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--copper)]/10">
                        <User size={18} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                    </div>
                    <div>
                        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Profil Bilgileri</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">Hesap detaylarınızı güncelleyin</p>
                    </div>
                </div>

                {/* Avatar + Role */}
                <div className="mb-6 flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--copper)] to-amber-700 text-[16px] font-bold text-white">
                        {initials}
                    </div>
                    <div>
                        <p className="text-[14px] font-semibold text-[var(--text-primary)]">{displayName}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                            <Shield size={11} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                            <span className="text-[11px] font-medium text-[var(--copper-light)]">{role}</span>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <div className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Ad Soyad
                        </label>
                        <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Adınız Soyadınız"
                            className="w-full rounded-xl border border-[var(--border-glass)] bg-white/[0.03] px-4 py-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all focus:border-[var(--copper)]/40 focus:ring-2 focus:ring-[var(--copper)]/10"
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            E-posta
                        </label>
                        <div className="relative">
                            <Mail size={14} strokeWidth={1.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                            <input
                                type="email"
                                value={email}
                                disabled
                                className="w-full rounded-xl border border-[var(--border-glass)] bg-white/[0.02] py-3 pl-10 pr-4 text-[13px] text-[var(--text-muted)] opacity-60 cursor-not-allowed"
                            />
                        </div>
                        <p className="mt-1 text-[10px] text-[var(--text-muted)]">E-posta değiştirmek için yöneticiyle iletişime geçin.</p>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-amber-700 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:shadow-xl hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                    >
                        {saving ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : saved ? (
                            <Check size={14} />
                        ) : (
                            <Save size={14} />
                        )}
                        {saving ? 'Kaydediliyor...' : saved ? 'Kaydedildi!' : 'Değişiklikleri Kaydet'}
                    </button>
                </div>
            </div>

            {/* ── Section 2: Tercihler ── */}
            <div className="mt-5 bento-card rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl">
                <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
                        {darkMode ? (
                            <Moon size={18} strokeWidth={1.5} className="text-indigo-400" />
                        ) : (
                            <Sun size={18} strokeWidth={1.5} className="text-amber-400" />
                        )}
                    </div>
                    <div>
                        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Tercihler</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">Görünüm ve arayüz ayarları</p>
                    </div>
                </div>

                {/* Dark Mode Toggle */}
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-4">
                    <div className="flex items-center gap-3">
                        {darkMode ? (
                            <Moon size={16} strokeWidth={1.5} className="text-indigo-400" />
                        ) : (
                            <Sun size={16} strokeWidth={1.5} className="text-amber-400" />
                        )}
                        <div>
                            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                                {darkMode ? 'Koyu Tema' : 'Açık Tema'}
                            </p>
                            <p className="text-[10px] text-[var(--text-muted)]">Arayüz rengini değiştirin</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setDarkMode(!darkMode)}
                        className={`relative h-7 w-12 rounded-full transition-colors duration-300 ${
                            darkMode ? 'bg-indigo-500' : 'bg-zinc-600'
                        }`}
                    >
                        <span
                            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-300 ${
                                darkMode ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                        />
                    </button>
                </div>
            </div>

            {/* ── Section 3: Tehlikeli Bölge ── */}
            <div className="mt-5 bento-card rounded-2xl border border-red-500/15 bg-red-500/[0.03] p-6 backdrop-blur-xl">
                <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
                        <AlertTriangle size={18} strokeWidth={1.5} className="text-red-400" />
                    </div>
                    <div>
                        <h2 className="text-[15px] font-semibold text-red-400">Tehlikeli Bölge</h2>
                        <p className="text-[11px] text-[var(--text-muted)]">Bu işlemler geri alınamaz</p>
                    </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-red-500/10 bg-red-500/[0.03] p-4">
                    <div>
                        <p className="text-[13px] font-semibold text-[var(--text-primary)]">Oturumu Kapat</p>
                        <p className="text-[10px] text-[var(--text-muted)]">Tüm oturum verileriniz temizlenir.</p>
                    </div>
                    <button
                        onClick={handleSignOut}
                        className="flex items-center gap-2 rounded-xl bg-red-500/15 px-4 py-2 text-[12px] font-semibold text-red-400 transition-all hover:bg-red-500/25 active:scale-[0.97]"
                    >
                        <LogOut size={14} strokeWidth={1.5} />
                        Çıkış Yap
                    </button>
                </div>
            </div>
        </div>
    )
}
