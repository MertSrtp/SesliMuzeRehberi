import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import {
    LayoutDashboard,
    Building2,
    Frame,
    Route,
    MessageSquareMore,
    Settings,
    LogOut,
    PanelLeft,
    X,
    Search,
    Bell,
    ChevronsUpDown,
    Headphones,
} from 'lucide-react'

/* ── Nav Config ──────────────────────────────────── */
interface NavItem {
    label: string
    path: string
    icon: React.ElementType
    section?: string
    badge?: number
    superAdminOnly?: boolean
}

const nav: NavItem[] = [
    { label: 'Gösterge Paneli', path: '/', icon: LayoutDashboard, section: 'GENEL' },
    { label: 'Müzeler', path: '/museums', icon: Building2, section: 'İÇERİK' },
    { label: 'Moderasyon', path: '/comments', icon: MessageSquareMore, superAdminOnly: true },
    { label: 'Ses & QR', path: '/audio-qr', icon: Headphones, section: 'MEDYA' },
    { label: 'Ayarlar', path: '/settings', icon: Settings, section: 'SİSTEM' },
]

/* ── UserCard (sidebar bottom) ───────────────────── */
function UserCard() {
    const { user, profile, signOut } = useAuthStore()
    const navigate = useNavigate()

    const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Admin'
    const initials = displayName.slice(0, 2).toUpperCase()
    const role = profile?.role === 'super_admin' ? 'Süper Admin' : 'Küratör'

    const handleSignOut = async () => {
        await signOut()
        navigate('/login', { replace: true })
    }

    return (
        <>
            <div className="flex cursor-pointer items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-white/[0.04]">
                <div className="relative">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--copper)] to-amber-700 text-[11px] font-bold text-white">
                        {initials}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--canvas)] bg-emerald-400" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-[var(--text-primary)]">{displayName}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{role}</p>
                </div>
                <ChevronsUpDown size={14} className="shrink-0 text-[var(--text-muted)]" />
            </div>
            <button
                onClick={handleSignOut}
                className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[12px] font-medium text-[var(--text-muted)] transition-colors hover:bg-red-500/10 hover:text-red-400"
            >
                <LogOut size={15} strokeWidth={1.5} />
                Çıkış Yap
            </button>
        </>
    )
}

export default function AdminLayout() {
    const { pathname } = useLocation()
    const [mobileOpen, setMobileOpen] = useState(false)
    const profile = useAuthStore((s) => s.profile)
    const userRole = profile?.role ?? ''
    const filteredNav = nav.filter((item) => !item.superAdminOnly || userRole === 'super_admin')
    const current = filteredNav.find((n) => n.path === pathname)

    return (
        <div className="flex h-screen overflow-hidden bg-[var(--canvas)] gallery-texture">

            {/* Mobile backdrop */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* ═══════════════════════════════════════════
          SIDEBAR — Floating Glass
      ═══════════════════════════════════════════ */}
            <aside
                className={`
          fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col
          border-r border-[var(--border-glass)]
          bg-[var(--canvas-glass)] backdrop-blur-2xl
          transition-transform duration-300
          lg:static lg:translate-x-0
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
            >
                {/* Brand */}
                <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--copper)] to-[var(--gold)] shadow-lg shadow-[var(--copper-glow)]">
                            <Building2 size={15} strokeWidth={2} className="text-white" />
                        </div>
                        <div>
                            <p className="text-[13px] font-bold tracking-tight text-[var(--text-primary)]">Müze Rehberi</p>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[var(--text-muted)]">Yönetim Paneli</p>
                        </div>
                    </div>
                    <button onClick={() => setMobileOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] lg:hidden">
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                {/* Nav */}
                <nav className="flex-1 overflow-y-auto px-4 py-4">
                    {filteredNav.map((item, i) => {
                        const active = pathname === item.path
                        const showSection = item.section && (i === 0 || filteredNav[i - 1].section !== item.section)
                        return (
                            <div key={item.path}>
                                {showSection && (
                                    <p className={`${i > 0 ? 'mt-6' : ''} mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]`}>
                                        {item.section}
                                    </p>
                                )}
                                <Link
                                    to={item.path}
                                    onClick={() => setMobileOpen(false)}
                                    className={`
                    nav-link group flex items-center gap-3 rounded-xl px-3 py-2.5 mb-0.5
                    text-[13px] font-medium
                    ${active
                                            ? 'nav-active bg-white/[0.06] text-[var(--text-primary)]'
                                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.03]'
                                        }
                  `}
                                >
                                    <item.icon
                                        size={17}
                                        strokeWidth={1.7}
                                        className={`shrink-0 ${active ? 'text-[var(--copper-light)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'}`}
                                    />
                                    <span className="flex-1">{item.label}</span>
                                    {item.badge && (
                                        <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--copper)]/20 px-1 text-[10px] font-bold text-[var(--copper-light)]">
                                            {item.badge}
                                        </span>
                                    )}
                                </Link>
                            </div>
                        )
                    })}
                </nav>

                {/* User */}
                <div className="border-t border-[var(--border-subtle)] p-3">
                    <UserCard />
                </div>
            </aside>

            {/* ═══════════════════════════════════════════
          MAIN
      ═══════════════════════════════════════════ */}
            <div className="flex flex-1 flex-col overflow-hidden">

                {/* ── Glassmorphism Topbar ───────────────── */}
                <header className="flex h-[56px] shrink-0 items-center justify-between border-b border-[var(--border-glass)] bg-[var(--canvas-glass)] px-6 backdrop-blur-2xl">
                    {/* Left */}
                    <div className="flex items-center gap-4">
                        <button onClick={() => setMobileOpen(true)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] lg:hidden">
                            <PanelLeft size={18} strokeWidth={1.5} />
                        </button>
                        <nav className="flex items-center gap-1.5 text-[13px]">
                            <span className="text-[var(--text-muted)]">Ana Sayfa</span>
                            <span className="text-[var(--text-muted)]">/</span>
                            <span className="font-semibold text-[var(--text-copper)]">{current?.label ?? 'Sayfa'}</span>
                        </nav>
                    </div>

                    {/* Right */}
                    <div className="flex items-center gap-2">
                        <button className="flex items-center gap-2.5 rounded-xl border border-[var(--border-glass)] bg-white/[0.03] px-3.5 py-[7px] text-[12px] text-[var(--text-muted)] transition-all hover:border-[var(--border-hover)] hover:bg-white/[0.05] hover:text-[var(--text-secondary)]">
                            <Search size={13} strokeWidth={1.5} />
                            <span className="hidden sm:inline">Koleksiyonda ara...</span>
                            <kbd className="ml-2 hidden rounded-md border border-[var(--border-subtle)] bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] sm:inline">⌘K</kbd>
                        </button>
                        <button className="relative rounded-xl p-2 text-[var(--text-muted)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text-primary)]">
                            <Bell size={16} strokeWidth={1.5} />
                            <span className="absolute right-1.5 top-1.5 h-[5px] w-[5px] rounded-full bg-[var(--copper)] ring-2 ring-[var(--canvas)]" />
                        </button>
                    </div>
                </header>

                {/* Content */}
                <main className="flex-1 overflow-y-auto">
                    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    )
}
