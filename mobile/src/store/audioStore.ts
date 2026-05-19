import { create } from 'zustand';
import { Audio, AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

// ─── Yerel Ses Dizini ──────────────────────────────────
const AUDIO_DIR = `${FileSystem.documentDirectory}audio/`;

async function ensureAudioDir() {
    const dirInfo = await FileSystem.getInfoAsync(AUDIO_DIR);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(AUDIO_DIR, { intermediates: true });
    }
}

// ─── Dosya adı üret ────────────────────────────────────
function getLocalFileName(audioId: string, url: string): string {
    const ext = url.split('.').pop()?.split('?')[0] || 'mp3';
    return `${audioId}.${ext}`;
}

// ─── Store Tipleri ─────────────────────────────────────
interface AudioState {
    // Durum
    sound: Audio.Sound | null;
    isPlaying: boolean;
    isLoading: boolean;
    isBuffering: boolean;
    currentAudioId: string | null;
    isDownloaded: boolean;
    didFinish: boolean;

    // İlerleme
    positionMs: number;
    durationMs: number;

    // Callback — ses doğal olarak bittiğinde çağrılır
    _onFinishCallback: (() => void) | null;

    // İşlemler
    loadAndPlay: (audioId: string, audioUrl: string, onFinish?: () => void) => Promise<void>;
    play: () => Promise<void>;
    pause: () => Promise<void>;
    seek: (positionMs: number) => Promise<void>;
    stop: () => Promise<void>;
    skipForward: (seconds?: number) => Promise<void>;
    skipBackward: (seconds?: number) => Promise<void>;
    checkIfDownloaded: (audioId: string, audioUrl: string) => Promise<boolean>;
}

export const useAudioStore = create<AudioState>((set, get) => ({
    sound: null,
    isPlaying: false,
    isLoading: false,
    isBuffering: false,
    currentAudioId: null,
    isDownloaded: false,
    didFinish: false,
    positionMs: 0,
    durationMs: 0,
    _onFinishCallback: null,

    // ─── Offline-First: Yükle ve Çal ──────────────────
    loadAndPlay: async (audioId: string, audioUrl: string, onFinish?: () => void) => {
        const { sound: currentSound } = get();

        // Varolan sesi temizle
        if (currentSound) {
            await currentSound.unloadAsync();
        }

        set({ isLoading: true, currentAudioId: audioId, positionMs: 0, durationMs: 0, didFinish: false, _onFinishCallback: onFinish || null });

        try {
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
            });

            await ensureAudioDir();

            const localFileName = getLocalFileName(audioId, audioUrl);
            const localUri = `${AUDIO_DIR}${localFileName}`;
            const fileInfo = await FileSystem.getInfoAsync(localUri);

            let sourceUri: string;
            let downloaded = false;

            if (fileInfo.exists) {
                // ✅ Yerel dosya var → Offline çal
                sourceUri = localUri;
                downloaded = true;
            } else {
                // 🌐 Online çal, arkada indir
                sourceUri = audioUrl;

                // Arka planda indirme başlat
                FileSystem.downloadAsync(audioUrl, localUri).catch((err) => {
                    console.warn('Arka plan indirme hatası:', err);
                });
            }

            const { sound: newSound } = await Audio.Sound.createAsync(
                { uri: sourceUri },
                { shouldPlay: true },
                (status: AVPlaybackStatus) => {
                    if (!status.isLoaded) return;
                    set({
                        positionMs: status.positionMillis || 0,
                        durationMs: status.durationMillis || 0,
                        isPlaying: status.isPlaying,
                        isBuffering: status.isBuffering || false,
                    });

                    // Şarkı bitti
                    if (status.didJustFinish) {
                        set({ isPlaying: false, positionMs: 0, didFinish: true });
                        // Callback'i tetikle (gamification vb.)
                        const cb = get()._onFinishCallback;
                        if (cb) cb();
                    }
                },
            );

            set({
                sound: newSound,
                isPlaying: true,
                isLoading: false,
                isDownloaded: downloaded,
            });

            // İndirme tamamlandıysa güncelle
            if (!downloaded) {
                FileSystem.getInfoAsync(localUri).then((info) => {
                    if (info.exists) set({ isDownloaded: true });
                });
            }
        } catch (err: any) {
            console.error('Ses yükleme hatası:', err);
            set({ isLoading: false });
        }
    },

    // ─── Play ──────────────────────────────────────────
    play: async () => {
        const { sound } = get();
        if (sound) {
            await sound.playAsync();
            set({ isPlaying: true });
        }
    },

    // ─── Pause ─────────────────────────────────────────
    pause: async () => {
        const { sound } = get();
        if (sound) {
            await sound.pauseAsync();
            set({ isPlaying: false });
        }
    },

    // ─── Seek ──────────────────────────────────────────
    seek: async (positionMs: number) => {
        const { sound } = get();
        if (sound) {
            await sound.setPositionAsync(positionMs);
            set({ positionMs });
        }
    },

    // ─── İleri Sar ─────────────────────────────────────
    skipForward: async (seconds = 15) => {
        const { sound, positionMs, durationMs } = get();
        if (sound) {
            const newPos = Math.min(positionMs + seconds * 1000, durationMs);
            await sound.setPositionAsync(newPos);
        }
    },

    // ─── Geri Sar ──────────────────────────────────────
    skipBackward: async (seconds = 15) => {
        const { sound, positionMs } = get();
        if (sound) {
            const newPos = Math.max(positionMs - seconds * 1000, 0);
            await sound.setPositionAsync(newPos);
        }
    },

    // ─── Stop ──────────────────────────────────────────
    stop: async () => {
        const { sound } = get();
        if (sound) {
            await sound.stopAsync();
            await sound.unloadAsync();
            set({
                sound: null,
                isPlaying: false,
                positionMs: 0,
                durationMs: 0,
                currentAudioId: null,
            });
        }
    },

    // ─── İndirilmiş mi Kontrol ────────────────────────
    checkIfDownloaded: async (audioId: string, audioUrl: string) => {
        await ensureAudioDir();
        const localFileName = getLocalFileName(audioId, audioUrl);
        const localUri = `${AUDIO_DIR}${localFileName}`;
        const fileInfo = await FileSystem.getInfoAsync(localUri);
        return fileInfo.exists;
    },
}));
