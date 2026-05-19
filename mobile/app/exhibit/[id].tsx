import { useEffect, useState, useRef, useCallback } from 'react';
import {
    View,
    Text,
    Image,
    Pressable,
    ScrollView,
    ActivityIndicator,
    StyleSheet,
    Dimensions,
    Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
    ArrowLeft,
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Download,
    CheckCircle,
    Volume2,
    Sparkles,
    Trophy,
    Award,
    X,
} from 'lucide-react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSpring,
    withSequence,
    withDelay,
    Easing,
    runOnJS,
    FadeIn,
    FadeInDown,
    ZoomIn,
} from 'react-native-reanimated';
import { supabase } from '../../src/lib/supabase';
import { useAudioStore } from '../../src/store/audioStore';
import { useUserStore, type BadgeWithStatus } from '../../src/store/userStore';
import Skeleton from '../../src/components/ui/Skeleton';
import type { Exhibit, AudioFile } from '../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_SIZE = SCREEN_WIDTH * 0.7;

// ─── Zaman Formatı ─────────────────────────────────────
function formatTime(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

// ─── İlerleme Çubuğu ───────────────────────────────────
function ProgressBar({
    position,
    duration,
    onSeek,
}: {
    position: number;
    duration: number;
    onSeek: (ms: number) => void;
}) {
    const progress = duration > 0 ? position / duration : 0;

    return (
        <View style={progressStyles.container}>
            <View style={progressStyles.track}>
                <View style={[progressStyles.fill, { width: `${progress * 100}%` }]} />
                <View
                    style={[
                        progressStyles.thumb,
                        { left: `${progress * 100}%` },
                    ]}
                />
            </View>
            <View style={progressStyles.timeRow}>
                <Text style={progressStyles.time}>{formatTime(position)}</Text>
                <Text style={progressStyles.time}>{formatTime(duration)}</Text>
            </View>
        </View>
    );
}

const progressStyles = StyleSheet.create({
    container: { marginTop: 32, paddingHorizontal: 4 },
    track: {
        height: 4,
        backgroundColor: '#2A2A3E',
        borderRadius: 2,
        position: 'relative',
    },
    fill: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        backgroundColor: '#818CF8',
        borderRadius: 2,
    },
    thumb: {
        position: 'absolute',
        top: -5,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#FFFFFF',
        marginLeft: -7,
        shadowColor: '#818CF8',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 6,
        elevation: 4,
    },
    timeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    time: {
        fontSize: 12,
        color: '#737373',
        fontVariant: ['tabular-nums'],
    },
});

// ─── Ana Sayfa ─────────────────────────────────────────
export default function ExhibitDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();

    const [exhibit, setExhibit] = useState<Exhibit | null>(null);
    const [audioFile, setAudioFile] = useState<AudioFile | null>(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [isOffline, setIsOffline] = useState(false);
    const [showReward, setShowReward] = useState(false);
    const [badgeModal, setBadgeModal] = useState<BadgeWithStatus | null>(null);
    const hasTracked = useRef(false);

    const { markExhibitAsListened } = useUserStore();

    // ─── Kutlama Animasyonu ────────────────────────────
    const rewardTranslateY = useSharedValue(-120);
    const rewardOpacity = useSharedValue(0);
    const rewardScale = useSharedValue(0.8);

    const rewardAnimStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: rewardTranslateY.value },
            { scale: rewardScale.value },
        ],
        opacity: rewardOpacity.value,
    }));

    const hideRewardJS = useCallback(() => setShowReward(false), []);

    const triggerReward = useCallback(() => {
        setShowReward(true);
        // Slide in + scale spring
        rewardTranslateY.value = withSpring(0, { damping: 12, stiffness: 120 });
        rewardOpacity.value = withTiming(1, { duration: 300 });
        rewardScale.value = withSpring(1, { damping: 10, stiffness: 150 });

        // 3.5 saniye sonra kaybol
        rewardTranslateY.value = withDelay(3500, withTiming(-120, { duration: 400 }, () => {
            runOnJS(hideRewardJS)();
        }));
        rewardOpacity.value = withDelay(3500, withTiming(0, { duration: 400 }));
        rewardScale.value = withDelay(3500, withTiming(0.8, { duration: 400 }));
    }, []);

    const {
        isPlaying,
        isLoading: audioLoading,
        isBuffering,
        isDownloaded,
        positionMs,
        durationMs,
        currentAudioId,
        loadAndPlay,
        play,
        pause,
        seek,
        skipForward,
        skipBackward,
        stop,
        checkIfDownloaded,
    } = useAudioStore();

    // ─── Ses Bittiğinde Puan Ver + Rozet Kontrolü ───────
    const handleAudioFinished = useCallback(async () => {
        if (hasTracked.current) return; // Tek seferlik
        if (!exhibit?.museum_id || !id) return;

        hasTracked.current = true;
        const result = await markExhibitAsListened(exhibit.museum_id, id);

        if (result.pointsAwarded) {
            triggerReward();

            // Yeni rozet kazandıysa, puan toastından sonra modal göster
            if (result.newBadge) {
                setTimeout(() => {
                    setBadgeModal(result.newBadge);
                }, 2000); // Puan toastı kaybolmadan önce badge modalı aç
            }
        }
    }, [exhibit, id, markExhibitAsListened, triggerReward]);

    // ─── Veri Çekimi ──────────────────────────────────
    useEffect(() => {
        if (!id) return;

        // Önceki eserin verisini temizle
        setExhibit(null);
        setAudioFile(null);
        setIsOffline(false);
        setShowReward(false);
        hasTracked.current = false;

        // Önceki sesi durdur
        stop();

        async function fetchData() {
            setPageLoading(true);
            try {
                // Eser bilgisi
                const { data: exhibitData } = await supabase
                    .from('exhibits')
                    .select('*')
                    .eq('id', id)
                    .single();

                if (exhibitData) setExhibit(exhibitData as Exhibit);

                // Ses dosyası (bu esere ait)
                const { data: audioData } = await supabase
                    .from('audio_files')
                    .select('*')
                    .eq('exhibit_id', id)
                    .limit(1)
                    .maybeSingle();

                if (audioData) {
                    const af = audioData as AudioFile;
                    setAudioFile(af);
                    // Offline mı kontrol et
                    const downloaded = await checkIfDownloaded(af.id, af.audio_url);
                    setIsOffline(downloaded);
                } else {
                    setAudioFile(null);
                }
            } catch (err) {
                console.error('Veri çekme hatası:', err);
            } finally {
                setPageLoading(false);
            }
        }

        fetchData();

        // Sayfadan çıkarken sesi durdur
        return () => {
            stop();
        };
    }, [id]);

    // İsDownloaded state senkronizasyonu
    useEffect(() => {
        if (isDownloaded) setIsOffline(true);
    }, [isDownloaded]);

    const handlePlayPause = async () => {
        if (!audioFile) return;

        if (currentAudioId === audioFile.id) {
            // Zaten bu ses yüklü
            if (isPlaying) {
                await pause();
            } else {
                await play();
            }
        } else {
            // Yeni ses yükle ve çal — ses bittiğinde handleAudioFinished tetiklenecek
            await loadAndPlay(audioFile.id, audioFile.audio_url, handleAudioFinished);
        }
    };

    const handleSeek = async (ms: number) => {
        await seek(ms);
    };

    const isCurrentAudio = currentAudioId === audioFile?.id;

    // ─── Yükleniyor ──────────────────────────────────
    if (pageLoading) {
        return (
            <View style={styles.container}>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                    <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2} />
                </Pressable>
                <View style={styles.loadingWrap}>
                    <View style={{ alignItems: 'center' }}>
                        <Skeleton width={IMAGE_SIZE} height={IMAGE_SIZE} borderRadius={24} />
                        <View style={{ height: 24 }} />
                        <Skeleton width={200} height={24} />
                        <View style={{ height: 12 }} />
                        <Skeleton width={140} height={14} />
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* ─── Geri Butonu ─── */}
            <Pressable style={styles.backButton} onPress={() => router.back()}>
                <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2} />
            </Pressable>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ─── Eser Görseli ─── */}
                <View style={styles.imageContainer}>
                    <View style={styles.imageShadow}>
                        <Image
                            source={{
                                uri:
                                    exhibit?.image_url ||
                                    'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=600&q=80',
                            }}
                            style={styles.exhibitImage}
                            resizeMode="cover"
                        />
                    </View>
                </View>

                {/* ─── Eser Bilgileri ─── */}
                <View style={styles.infoSection}>
                    <Text style={styles.exhibitTitle}>{exhibit?.title || 'Eser'}</Text>

                    {exhibit?.description ? (
                        <Text style={styles.exhibitEra}>{exhibit.description}</Text>
                    ) : null}

                    {/* ─── Offline Durum ─── */}
                    <View style={styles.offlineBadge}>
                        {isOffline ? (
                            <>
                                <CheckCircle size={14} color="#22C55E" strokeWidth={2} />
                                <Text style={styles.offlineTextGreen}>Çevrimdışı Hazır</Text>
                            </>
                        ) : (
                            <>
                                <Download size={14} color="#737373" strokeWidth={2} />
                                <Text style={styles.offlineTextGray}>Çevrimiçi</Text>
                            </>
                        )}
                    </View>
                </View>

                {/* ─── İlerleme Çubuğu ─── */}
                {audioFile ? (
                    <View style={styles.playerSection}>
                        <ProgressBar
                            position={isCurrentAudio ? positionMs : 0}
                            duration={
                                isCurrentAudio
                                    ? durationMs
                                    : (audioFile.duration_seconds || 0) * 1000
                            }
                            onSeek={handleSeek}
                        />

                        {/* ─── Kontroller ─── */}
                        <View style={styles.controlsRow}>
                            {/* Geri Sar */}
                            <Pressable
                                style={styles.secondaryButton}
                                onPress={() => skipBackward(15)}
                            >
                                <SkipBack size={22} color="#A3A3A3" strokeWidth={2} />
                                <Text style={styles.skipLabel}>15</Text>
                            </Pressable>

                            {/* Play / Pause */}
                            <Pressable
                                style={styles.playButton}
                                onPress={handlePlayPause}
                                disabled={audioLoading}
                            >
                                {audioLoading || isBuffering ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : isCurrentAudio && isPlaying ? (
                                    <Pause size={28} color="#FFFFFF" strokeWidth={2.5} />
                                ) : (
                                    <Play
                                        size={28}
                                        color="#FFFFFF"
                                        strokeWidth={2.5}
                                        style={{ marginLeft: 3 }}
                                    />
                                )}
                            </Pressable>

                            {/* İleri Sar */}
                            <Pressable
                                style={styles.secondaryButton}
                                onPress={() => skipForward(15)}
                            >
                                <SkipForward size={22} color="#A3A3A3" strokeWidth={2} />
                                <Text style={styles.skipLabel}>15</Text>
                            </Pressable>
                        </View>
                    </View>
                ) : (
                    <View style={styles.noAudioWrap}>
                        <Volume2 size={32} color="#404040" strokeWidth={1.5} />
                        <Text style={styles.noAudioText}>
                            Bu eser için ses dosyası bulunamadı.
                        </Text>
                    </View>
                )}

                {/* ─── Uzun Açıklama ─── */}
                {exhibit?.long_text ? (
                    <View style={styles.longTextSection}>
                        <Text style={styles.longTextTitle}>Eser Hakkında</Text>
                        <Text style={styles.longText}>{exhibit.long_text}</Text>
                    </View>
                ) : null}
            </ScrollView>

            {/* ─── Kutlama Toast ─── */}
            {showReward && (
                <Animated.View style={[styles.rewardToast, rewardAnimStyle]}>
                    <View style={styles.rewardIcon}>
                        <Trophy size={22} color="#FBBF24" strokeWidth={2} />
                    </View>
                    <View style={styles.rewardTextWrap}>
                        <Text style={styles.rewardTitle}>🎉 Harika!</Text>
                        <Text style={styles.rewardMessage}>Bu eseri dinleyerek +10 Puan kazandın!</Text>
                    </View>
                </Animated.View>
            )}

            {/* ─── FAB: Eserle Konuş ─── */}
            <Pressable
                style={styles.fab}
                onPress={() => router.push(`/exhibit/chat/${id}` as any)}
            >
                <Sparkles size={20} color="#FFFFFF" strokeWidth={2} />
                <Text style={styles.fabText}>Eserle Konuş</Text>
            </Pressable>

            {/* ─── Rozet Kutlama Modalı ─── */}
            <Modal
                visible={!!badgeModal}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setBadgeModal(null)}
            >
                <View style={styles.badgeModalOverlay}>
                    <Animated.View
                        entering={ZoomIn.duration(500).springify()}
                        style={styles.badgeModalCard}
                    >
                        {/* Kapatma Butonu */}
                        <Pressable
                            style={styles.badgeModalClose}
                            onPress={() => setBadgeModal(null)}
                        >
                            <X size={18} color="#737373" strokeWidth={2} />
                        </Pressable>

                        {/* İkon */}
                        <Animated.View
                            entering={ZoomIn.delay(200).duration(400).springify()}
                            style={styles.badgeModalIconWrap}
                        >
                            {badgeModal?.icon_url && badgeModal.icon_url.length <= 4 ? (
                                <Text style={{ fontSize: 48 }}>{badgeModal.icon_url}</Text>
                            ) : (
                                <Award size={48} color="#FBBF24" strokeWidth={1.5} />
                            )}
                        </Animated.View>

                        {/* Metin */}
                        <Animated.Text
                            entering={FadeInDown.delay(300).duration(400)}
                            style={styles.badgeModalTitle}
                        >
                            🎉 Tebrikler!
                        </Animated.Text>

                        <Animated.Text
                            entering={FadeInDown.delay(400).duration(400)}
                            style={styles.badgeModalSubtitle}
                        >
                            Yeni bir rozet kazandın!
                        </Animated.Text>

                        <Animated.View
                            entering={FadeInDown.delay(500).duration(400)}
                            style={styles.badgeModalBadge}
                        >
                            <Text style={styles.badgeModalBadgeName}>
                                {badgeModal?.name}
                            </Text>
                            <Text style={styles.badgeModalBadgeDesc}>
                                {badgeModal?.description}
                            </Text>
                        </Animated.View>

                        {/* Kapat Butonu */}
                        <Animated.View entering={FadeInDown.delay(600).duration(400)}>
                            <Pressable
                                style={styles.badgeModalButton}
                                onPress={() => setBadgeModal(null)}
                            >
                                <Text style={styles.badgeModalButtonText}>Harika!</Text>
                            </Pressable>
                        </Animated.View>
                    </Animated.View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111111',
    },
    scrollContent: {
        paddingBottom: 100,
    },
    loadingWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 120,
    },

    // ─── Geri Butonu
    backButton: {
        position: 'absolute',
        top: 52,
        left: 16,
        zIndex: 10,
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ─── Görsel
    imageContainer: {
        alignItems: 'center',
        paddingTop: 100,
        paddingBottom: 24,
    },
    imageShadow: {
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 24,
        elevation: 20,
    },
    exhibitImage: {
        width: IMAGE_SIZE,
        height: IMAGE_SIZE,
        borderRadius: 24,
    },

    // ─── Bilgiler
    infoSection: {
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    exhibitTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 6,
    },
    exhibitEra: {
        fontSize: 14,
        color: '#A3A3A3',
        textAlign: 'center',
        lineHeight: 20,
    },
    offlineBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        backgroundColor: '#1A1A2E',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 6,
    },
    offlineTextGreen: {
        fontSize: 12,
        fontWeight: '600',
        color: '#22C55E',
    },
    offlineTextGray: {
        fontSize: 12,
        fontWeight: '600',
        color: '#737373',
    },

    // ─── Player
    playerSection: {
        paddingHorizontal: 32,
        marginTop: 8,
    },
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 24,
        gap: 32,
    },
    playButton: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    secondaryButton: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 48,
        height: 48,
    },
    skipLabel: {
        fontSize: 10,
        color: '#737373',
        marginTop: 2,
        fontWeight: '600',
    },

    // ─── Ses Yok
    noAudioWrap: {
        alignItems: 'center',
        paddingVertical: 40,
        gap: 12,
    },
    noAudioText: {
        fontSize: 14,
        color: '#525252',
    },

    // ─── Uzun Metin
    longTextSection: {
        paddingHorizontal: 24,
        marginTop: 40,
    },
    longTextTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 12,
    },
    longText: {
        fontSize: 14,
        lineHeight: 24,
        color: '#A3A3A3',
    },

    // ─── FAB
    fab: {
        position: 'absolute',
        bottom: 32,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4F46E5',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 28,
        gap: 8,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.45,
        shadowRadius: 14,
        elevation: 10,
    },
    fabText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },

    // ─── Kutlama Toast
    rewardToast: {
        position: 'absolute',
        top: 60,
        left: 20,
        right: 20,
        zIndex: 100,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.3)',
        paddingVertical: 14,
        paddingHorizontal: 16,
        gap: 12,
        shadowColor: '#FBBF24',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 12,
    },
    rewardIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(251, 191, 36, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    rewardTextWrap: {
        flex: 1,
    },
    rewardTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#FBBF24',
        marginBottom: 2,
    },
    rewardMessage: {
        fontSize: 13,
        color: '#D4D4D4',
        fontWeight: '500',
    },

    // ─── Rozet Modal
    badgeModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    badgeModalCard: {
        width: '100%',
        backgroundColor: '#1A1A2E',
        borderRadius: 28,
        paddingVertical: 40,
        paddingHorizontal: 28,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.2)',
        shadowColor: '#FBBF24',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
        elevation: 16,
    },
    badgeModalClose: {
        position: 'absolute',
        top: 16,
        right: 16,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#262640',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeModalIconWrap: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(251, 191, 36, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 2,
        borderColor: 'rgba(251, 191, 36, 0.3)',
    },
    badgeModalTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#FBBF24',
        marginBottom: 4,
    },
    badgeModalSubtitle: {
        fontSize: 15,
        color: '#A3A3A3',
        marginBottom: 20,
    },
    badgeModalBadge: {
        backgroundColor: 'rgba(251, 191, 36, 0.08)',
        borderRadius: 16,
        paddingVertical: 16,
        paddingHorizontal: 24,
        alignItems: 'center',
        width: '100%',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.15)',
    },
    badgeModalBadgeName: {
        fontSize: 20,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 6,
        textAlign: 'center',
    },
    badgeModalBadgeDesc: {
        fontSize: 13,
        color: '#A3A3A3',
        textAlign: 'center',
        lineHeight: 19,
    },
    badgeModalButton: {
        backgroundColor: '#FBBF24',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 48,
    },
    badgeModalButtonText: {
        fontSize: 16,
        fontWeight: '800',
        color: '#111111',
    },
});

