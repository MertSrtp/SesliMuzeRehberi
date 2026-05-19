import { useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import AdminLayout from './components/layout/AdminLayout'
import LoginPage from './pages/Login'
import DashboardPage from './pages/Dashboard'
import MuseumsPage from './pages/Museums'
import MuseumDetail from './pages/MuseumDetail'
import AudioQRPage from './pages/AudioQR'
import CommentsPage from './pages/Comments'
import SettingsPage from './pages/Settings'
import { Loader2 } from 'lucide-react'

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">{title}</h1>
      <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">Bu sayfa yakında aktif olacak.</p>
    </div>
  )
}

/* ── Auth-Aware Router ───────────────────────────── */
export default function App() {
  const session = useAuthStore((s) => s.session)
  const isLoading = useAuthStore((s) => s.isLoading)
  const initializeAuth = useAuthStore((s) => s.initializeAuth)
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    const cleanup = initializeAuth()
    return cleanup
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Show loading spinner while checking auth — max 4 seconds
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#030303] gallery-texture">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} strokeWidth={1.5} className="animate-spin text-[var(--copper-light)]" />
          <p className="text-[13px] text-zinc-500">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public: Login */}
        <Route
          path="/login"
          element={session ? <Navigate to="/" replace /> : <LoginPage />}
        />

        {/* Protected: Admin */}
        <Route
          path="/"
          element={session ? <AdminLayout /> : <Navigate to="/login" replace />}
        >
          <Route index element={<DashboardPage />} />
          <Route path="museums" element={<MuseumsPage />} />
          <Route path="museums/:id" element={<MuseumDetail />} />
          <Route path="comments" element={<CommentsPage />} />
          <Route path="audio-qr" element={<AudioQRPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

