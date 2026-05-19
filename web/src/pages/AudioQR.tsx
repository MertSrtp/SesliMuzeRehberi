import { useEffect, useState, useCallback, useRef } from 'react'
import {
    Plus,
    Headphones,
    Loader2,
    QrCode,
    Download,
    Volume2,
    Globe,
    Clock,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useAudioStore } from '../store/audioStore'
import { useExhibitStore } from '../store/exhibitStore'
import { useMuseumStore } from '../store/museumStore'
import AddAudioDrawer from '../components/audio/AddAudioDrawer'

/* ── Language flag helper ─────────────────────────── */
const LANG_LABELS: Record<string, string> = {
    tr: '🇹🇷 Türkçe',
    en: '🇬🇧 English',
    de: '🇩🇪 Deutsch',
    fr: '🇫🇷 Français',
    es: '🇪🇸 Español',
    ar: '🇸🇦 العربية',
    ja: '🇯🇵 日本語',
}

function formatDuration(sec: number | null): string {
    if (!sec) return '—'
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s.toString().padStart(2, '0')}`
}

export default function AudioQRPage() {
    const { museums, fetchMuseums } = useMuseumStore()
    const { exhibits, fetchExhibits } = useExhibitStore()
    const { audioFiles, isLoading: audioLoading, fetchAudioFiles } = useAudioStore()

    const [selectedMuseumId, setSelectedMuseumId] = useState('')
    const [selectedExhibitId, setSelectedExhibitId] = useState('')
    const [drawerOpen, setDrawerOpen] = useState(false)
    const qrRef = useRef<HTMLDivElement>(null)

    // Load museums
    useEffect(() => {
        if (museums.length === 0) fetchMuseums()
    }, [museums.length, fetchMuseums])

    // Load exhibits when museum changes
    useEffect(() => {
        if (selectedMuseumId) {
            fetchExhibits(selectedMuseumId)
            setSelectedExhibitId('')
        }
    }, [selectedMuseumId, fetchExhibits])

    // Load audio files when exhibit changes
    useEffect(() => {
        if (selectedExhibitId) {
            fetchAudioFiles(selectedExhibitId)
        }
    }, [selectedExhibitId, fetchAudioFiles])

    const filteredExhibits = selectedMuseumId
        ? exhibits.filter((e) => e.museum_id === selectedMuseumId)
        : exhibits

    const selectedExhibit = exhibits.find((e) => e.id === selectedExhibitId)

    // Download QR
    const handleDownloadQR = useCallback(() => {
        if (!qrRef.current) return
        const svg = qrRef.current.querySelector('svg')
        if (!svg) return

        const svgData = new XMLSerializer().serializeToString(svg)
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        const img = new Image()

        img.onload = () => {
            canvas.width = 1024
            canvas.height = 1024
            ctx!.fillStyle = '#0A0A0A'
            ctx!.fillRect(0, 0, 1024, 1024)
            ctx!.drawImage(img, 0, 0, 1024, 1024)
            const url = canvas.toDataURL('image/png')
            const a = document.createElement('a')
            a.download = `qr-${selectedExhibit?.title?.replace(/\s+/g, '-') ?? 'exhibit'}.png`
            a.href = url
            a.click()
        }

        img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)))
    }, [selectedExhibit])

    const inputCls = 'flex-1 appearance-none bg-transparent text-[13px] text-[var(--text-primary)] outline-none placeholder-[var(--text-muted)]'

    return (
        <div>
            {/* ── Header ─────────────────────────────── */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Ses & QR</h1>
                <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-[var(--text-secondary)]">
                    Ses dosyalarını yönetin ve yazdırılabilir QR kodları oluşturun.
                </p>
            </div>

            {/* ── Selection Bar ──────────────────────── */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                {/* Museum select */}
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] px-5 py-3 backdrop-blur-xl sm:flex-1">
                    <Globe size={15} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
                    <select value={selectedMuseumId} onChange={(e) => setSelectedMuseumId(e.target.value)} className={inputCls}>
                        <option value="" className="bg-[#111] text-white">Müze Seçin...</option>
                        {museums.map((m) => (
                            <option key={m.id} value={m.id} className="bg-[#111] text-white">{m.name}</option>
                        ))}
                    </select>
                </div>

                {/* Exhibit select */}
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] px-5 py-3 backdrop-blur-xl sm:flex-1">
                    <Headphones size={15} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
                    <select
                        value={selectedExhibitId}
                        onChange={(e) => setSelectedExhibitId(e.target.value)}
                        disabled={!selectedMuseumId}
                        className={inputCls + ' disabled:opacity-40'}
                    >
                        <option value="" className="bg-[#111] text-white">
                            {selectedMuseumId ? 'Eser Seçin...' : 'Önce müze seçin'}
                        </option>
                        {filteredExhibits.map((e) => (
                            <option key={e.id} value={e.id} className="bg-[#111] text-white">{e.title}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* ── No exhibit selected ────────────────── */}
            {!selectedExhibitId && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] bg-[var(--canvas-glass)] py-24 backdrop-blur-xl">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--copper)]/10">
                        <QrCode size={28} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold text-[var(--text-primary)]">Bir Eser Seçin</h3>
                    <p className="mt-1.5 max-w-xs text-center text-[13px] text-[var(--text-secondary)]">
                        Ses dosyalarını yönetmek ve QR kodu oluşturmak için yukarıdan bir müze ve eser seçin.
                    </p>
                </div>
            )}

            {/* ── Dual Panel ─────────────────────────── */}
            {selectedExhibitId && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">

                    {/* LEFT — Audio Management (3/5) */}
                    <div className="bento-card flex flex-col rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] backdrop-blur-xl lg:col-span-3">
                        {/* Card header */}
                        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
                            <div className="flex items-center gap-2">
                                <Volume2 size={16} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                <h2 className="text-[14px] font-bold text-[var(--text-primary)]">Ses Dosyaları</h2>
                                <span className="rounded-md bg-[var(--copper)]/15 px-1.5 py-0.5 text-[9px] font-bold text-[var(--copper-light)]">
                                    {audioFiles.length}
                                </span>
                            </div>
                            <button
                                onClick={() => setDrawerOpen(true)}
                                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[var(--copper)] to-amber-700 px-3 py-1.5 text-[11px] font-semibold text-white shadow-md shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.97]"
                            >
                                <Plus size={12} strokeWidth={2.5} />
                                Ses Ekle
                            </button>
                        </div>

                        {/* Audio list */}
                        <div className="flex-1 p-4">
                            {audioLoading && (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 size={22} className="animate-spin text-[var(--copper-light)]" />
                                </div>
                            )}

                            {!audioLoading && audioFiles.length === 0 && (
                                <div className="flex flex-col items-center py-12 text-center">
                                    <Headphones size={24} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                                    <p className="mt-3 text-[13px] text-[var(--text-secondary)]">Bu eser için henüz ses dosyası yok.</p>
                                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">"+ Ses Ekle" ile başlayın.</p>
                                </div>
                            )}

                            {!audioLoading && audioFiles.length > 0 && (
                                <div className="space-y-2">
                                    {audioFiles.map((af) => (
                                        <div
                                            key={af.id}
                                            className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-4 py-3 transition-colors hover:bg-white/[0.04]"
                                        >
                                            {/* Play indicator */}
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--copper)]/10">
                                                <Volume2 size={15} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                                            </div>

                                            {/* Info */}
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                                                    {af.title || 'Başlıksız'}
                                                </p>
                                                <p className="text-[10px] text-[var(--text-muted)]">
                                                    {LANG_LABELS[af.language] || af.language}
                                                </p>
                                            </div>

                                            {/* Duration */}
                                            <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                                                <Clock size={11} strokeWidth={1.5} />
                                                {formatDuration(af.duration_seconds)}
                                            </div>

                                            {/* Status */}
                                            <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase ${af.is_active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                                                {af.is_active ? 'Aktif' : 'Pasif'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT — QR Code Generator (2/5) */}
                    <div className="bento-card flex flex-col items-center rounded-2xl border border-[var(--border-glass)] bg-[var(--canvas-glass)] p-6 backdrop-blur-xl lg:col-span-2">
                        <div className="flex items-center gap-2">
                            <QrCode size={16} strokeWidth={1.5} className="text-[var(--copper-light)]" />
                            <h2 className="text-[14px] font-bold text-[var(--text-primary)]">QR Kod</h2>
                        </div>
                        <p className="mt-1 text-center text-[11px] text-[var(--text-muted)]">
                            {selectedExhibit?.title ?? 'Eser'}
                        </p>

                        {/* QR Code */}
                        <div
                            ref={qrRef}
                            className="mt-6 flex items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-white p-6"
                        >
                            <QRCodeSVG
                                value={`exhibit:${selectedExhibitId}`}
                                size={200}
                                level="H"
                                bgColor="#FFFFFF"
                                fgColor="#0A0A0A"
                            />
                        </div>

                        <p className="mt-4 rounded-lg bg-white/[0.04] px-3 py-1.5 text-center font-mono text-[10px] text-[var(--text-muted)]">
                            exhibit:{selectedExhibitId.slice(0, 8)}...
                        </p>

                        {/* Download button */}
                        <button
                            onClick={handleDownloadQR}
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--copper)] to-[var(--gold)] px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-[var(--copper-glow)] transition-all hover:brightness-110 active:scale-[0.98]"
                        >
                            <Download size={15} strokeWidth={2} />
                            QR Kodu İndir (PNG)
                        </button>
                    </div>
                </div>
            )}

            {/* ── Drawer ─────────────────────────────── */}
            <AddAudioDrawer
                open={drawerOpen}
                onClose={() => { setDrawerOpen(false) }}
                exhibitId={selectedExhibitId}
            />
        </div>
    )
}
