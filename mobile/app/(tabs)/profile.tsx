import { useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
    Dimensions,
    Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
    User,
    Trophy,
    Lock,
    Award,
    Flame,
    Map,
    Headphones,
    Compass,
    Pencil,
    LogOut,
    Settings,
    AlertTriangle,
    X as XIcon,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useUserStore, type BadgeWithStatus } from '../../src/store/userStore';
import { useAuthStore } from '../../src/store/authStore';
import Skeleton from '../../src/components/ui/Skeleton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BADGE_SIZE = (SCREEN_WIDTH - 64) / 3;

// ─── Rozet Kartı ───────────────────────────────────────
function BadgeCard({
    badge,
    index,
}: {
    badge: BadgeWithStatus;
    index: number;
}) {
    const hasEmoji = badge.icon_url && badge.icon_url.length <= 4;

    return (
        <Animated.View
            entering={FadeInDown.delay(index * 60).duration(400)}
            style={[styles.badgeCard, !badge.earned && styles.badgeLocked]}
        >
            <View
                style={[
                    styles.badgeIconWrap,
                    badge.earned ? styles.badgeIconEarned : styles.badgeIconLocked,
                ]}
            >
                {hasEmoji ? (
                    <Text style={styles.badgeEmoji}>{badge.icon_url}</Text>
                ) : (
                    <Award
                        size={28}
                        color={badge.earned ? '#F59E0B' : '#404040'}
                        strokeWidth={1.8}
                    />
                )}
                {!badge.earned && (
                    <View style={styles.lockOverlay}>
                        <Lock size={12} color="#737373" strokeWidth={2.5} />
                    </View>
                )}
            </View>
            <Text
                style={[styles.badgeName, !badge.earned && styles.badgeNameLocked]}
                numberOfLines={2}
            >
                {badge.name}
            </Text>
            {badge.earned && badge.earned_at && (
                <Text style={styles.badgeDate}>
                    {new Date(badge.earned_at).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'short',
                    })}
                </Text>
            )}
        </Animated.View>
    );
}

// ─── Stat Kartı ────────────────────────────────────────
function StatCard({
    icon: Icon,
    value,
    label,
    color,
}: {
    icon: any;
    value: string | number;
    label: string;
    color: string;
}) {
    return (
        <View style={styles.statCard}>
            <Icon size={20} color={color} strokeWidth={2} />
            <Text style={[styles.statValue, { color }]}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

// ─── Ana Ekran ─────────────────────────────────────────
export default function ProfileScreen() {
    const router = useRouter();
    const { profile, badges, isLoading, fetchUserProfile, penaltyDetected, dismissPenalty } = useUserStore();
    const { signOut } = useAuthStore();

    useEffect(() => {
        fetchUserProfile();
    }, []);

    const earnedCount = badges.filter((b) => b.earned).length;

    const handleSignOut = () => {
        Alert.alert('Çıkış Yap', 'Oturumunuzdan çıkmak istiyor musunuz?', [
            { text: 'İptal', style: 'cancel' },
            {
                text: 'Çıkış',
                style: 'destructive',
                onPress: async () => {
                    await signOut();
                    router.replace('/(auth)/login' as any);
                },
            },
        ]);
    };

    if (isLoading && !profile) {
        return (
            <View style={styles.container}>
                <View style={styles.loadingWrap}>
                    <Skeleton width={80} height={80} borderRadius={40} />
                    <View style={{ height: 16 }} />
                    <Skeleton width={160} height={22} />
                    <View style={{ height: 8 }} />
                    <Skeleton width={120} height={14} />
                </View>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
        >
            {/* ─── Profil Kartı ─── */}
            <Animated.View entering={FadeInDown.duration(500)} style={styles.profileCard}>
                {/* Avatar */}
                <View style={styles.avatarRing}>
                    <View style={styles.avatar}>
                        <User size={40} color="#818CF8" strokeWidth={1.5} />
                    </View>
                </View>

                {/* İsim & Unvan */}
                <Text style={styles.userName}>
                    {profile?.full_name || 'Ziyaretçi'}
                </Text>
                <View style={styles.titleBadge}>
                    <Compass size={12} color="#F59E0B" strokeWidth={2} />
                    <Text style={styles.titleText}>Müze Kâşifi</Text>
                </View>
            </Animated.View>

            {/* ─── Ceza Uyarısı ─── */}
            {penaltyDetected && (
                <Animated.View
                    entering={FadeInDown.delay(50).duration(400)}
                    style={styles.penaltyBanner}
                >
                    <AlertTriangle size={18} color="#F87171" strokeWidth={2} />
                    <View style={styles.penaltyTextWrap}>
                        <Text style={styles.penaltyTitle}>Ceza Uyarısı</Text>
                        <Text style={styles.penaltyDesc}>
                            Bir veya daha fazla yorumun topluluk kurallarımıza uymadığı için reddedildi. -20 Puan ceza aldın.
                        </Text>
                    </View>
                    <Pressable style={styles.penaltyClose} onPress={dismissPenalty}>
                        <XIcon size={14} color="#F87171" strokeWidth={2} />
                    </Pressable>
                </Animated.View>
            )}

            {/* ─── Puan & İstatistikler ─── */}
            <Animated.View
                entering={FadeInDown.delay(100).duration(500)}
                style={styles.statsSection}
            >
                {/* Büyük Puan */}
                <View style={styles.pointsCard}>
                    <View style={styles.pointsGlow}>
                        <Trophy size={28} color="#F59E0B" strokeWidth={2} />
                    </View>
                    <View style={styles.pointsInfo}>
                        <Text style={styles.pointsValue}>
                            {profile?.total_points ?? 0}
                        </Text>
                        <Text style={styles.pointsLabel}>Toplam Puan</Text>
                    </View>
                    <View style={styles.rankBadge}>
                        <Text style={styles.rankText}>🏆 İlk %5</Text>
                    </View>
                </View>

                {/* Alt Statlar */}
                <View style={styles.statsRow}>
                    <StatCard
                        icon={Award}
                        value={earnedCount}
                        label="Rozet"
                        color="#818CF8"
                    />
                    <StatCard
                        icon={Map}
                        value={0}
                        label="Müze"
                        color="#22C55E"
                    />
                    <StatCard
                        icon={Headphones}
                        value={0}
                        label="Dinleme"
                        color="#F97316"
                    />
                </View>
            </Animated.View>

            {/* ─── Rozet Vitrini ─── */}
            <Animated.View
                entering={FadeInDown.delay(200).duration(500)}
                style={styles.badgeSection}
            >
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionDot} />
                    <Text style={styles.sectionTitle}>Rozet Vitrini</Text>
                    <Text style={styles.sectionCount}>
                        {earnedCount}/{badges.length}
                    </Text>
                </View>

                {badges.length === 0 ? (
                    <View style={styles.emptyBadges}>
                        <Award size={40} color="#2A2A3E" strokeWidth={1.5} />
                        <Text style={styles.emptyText}>
                            Henüz rozet eklenmemiş.
                        </Text>
                    </View>
                ) : (
                    <View style={styles.badgeGrid}>
                        {badges.map((badge, i) => (
                            <BadgeCard key={badge.id} badge={badge} index={i} />
                        ))}
                    </View>
                )}
            </Animated.View>

            {/* ─── Motivasyon ─── */}
            <Animated.View
                entering={FadeInDown.delay(300).duration(500)}
                style={styles.motivationCard}
            >
                <Flame size={20} color="#F97316" strokeWidth={2} />
                <Text style={styles.motivationText}>
                    Müze keşiflerine devam et ve yeni rozetler kazan! 🎯
                </Text>
            </Animated.View>

            {/* ─── Aksiyon Butonları ─── */}
            <Animated.View
                entering={FadeInDown.delay(400).duration(500)}
                style={styles.actionSection}
            >
                <Pressable
                    style={styles.editBtn}
                    onPress={() => router.push('/edit-profile' as any)}
                >
                    <Pencil size={18} color="#818CF8" strokeWidth={2} />
                    <Text style={styles.editBtnText}>Profili Düzenle</Text>
                </Pressable>

                <Pressable
                    style={styles.editBtn}
                    onPress={() => router.push('/settings' as any)}
                >
                    <Settings size={18} color="#818CF8" strokeWidth={2} />
                    <Text style={styles.editBtnText}>Ayarlar</Text>
                </Pressable>

                <Pressable
                    style={styles.signOutBtn}
                    onPress={handleSignOut}
                >
                    <LogOut size={18} color="#F87171" strokeWidth={2} />
                    <Text style={styles.signOutBtnText}>Çıkış Yap</Text>
                </Pressable>
            </Animated.View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111111',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    loadingWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 120,
    },

    // ─── Profil Kartı
    profileCard: {
        alignItems: 'center',
        paddingTop: 64,
        paddingBottom: 24,
        backgroundColor: '#0D0D14',
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    avatarRing: {
        width: 96,
        height: 96,
        borderRadius: 48,
        borderWidth: 2,
        borderColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    avatar: {
        width: 84,
        height: 84,
        borderRadius: 42,
        backgroundColor: '#1A1A2E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    userName: {
        fontSize: 22,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 6,
    },
    titleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        paddingHorizontal: 14,
        paddingVertical: 5,
        borderRadius: 16,
        gap: 6,
    },
    titleText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#F59E0B',
    },

    // ─── Puan & Statlar
    statsSection: {
        paddingHorizontal: 16,
        marginTop: 20,
    },
    pointsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 20,
        padding: 20,
        marginBottom: 12,
    },
    pointsGlow: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    pointsInfo: {
        flex: 1,
    },
    pointsValue: {
        fontSize: 32,
        fontWeight: '900',
        color: '#F59E0B',
        fontVariant: ['tabular-nums'],
    },
    pointsLabel: {
        fontSize: 13,
        color: '#737373',
        marginTop: 2,
    },
    rankBadge: {
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    rankText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#F59E0B',
    },
    statsRow: {
        flexDirection: 'row',
        gap: 10,
    },
    statCard: {
        flex: 1,
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
        gap: 6,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '800',
    },
    statLabel: {
        fontSize: 11,
        color: '#737373',
        fontWeight: '500',
    },

    // ─── Rozet Vitrini
    badgeSection: {
        paddingHorizontal: 16,
        marginTop: 28,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#818CF8',
        marginRight: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FFFFFF',
        flex: 1,
    },
    sectionCount: {
        fontSize: 13,
        color: '#737373',
        fontWeight: '600',
    },
    badgeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    badgeCard: {
        width: BADGE_SIZE,
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        paddingVertical: 16,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    badgeLocked: {
        opacity: 0.5,
    },
    badgeIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
        position: 'relative',
    },
    badgeIconEarned: {
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
    },
    badgeIconLocked: {
        backgroundColor: '#262640',
    },
    badgeEmoji: {
        fontSize: 28,
    },
    lockOverlay: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        backgroundColor: '#1A1A2E',
        borderRadius: 10,
        padding: 3,
    },
    badgeName: {
        fontSize: 11,
        fontWeight: '600',
        color: '#FFFFFF',
        textAlign: 'center',
        lineHeight: 15,
    },
    badgeNameLocked: {
        color: '#525252',
    },
    badgeDate: {
        fontSize: 10,
        color: '#737373',
        marginTop: 4,
    },
    emptyBadges: {
        alignItems: 'center',
        paddingVertical: 40,
        gap: 12,
    },
    emptyText: {
        fontSize: 14,
        color: '#525252',
    },

    // ─── Motivasyon
    motivationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        marginHorizontal: 16,
        marginTop: 24,
        padding: 16,
        gap: 12,
    },
    motivationText: {
        flex: 1,
        fontSize: 13,
        color: '#A3A3A3',
        lineHeight: 20,
    },

    // ─── Aksiyon Butonları
    actionSection: {
        paddingHorizontal: 16,
        marginTop: 20,
        gap: 10,
    },
    editBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 14,
        paddingVertical: 15,
        gap: 10,
        borderWidth: 1,
        borderColor: '#262640',
    },
    editBtnText: {
        color: '#818CF8',
        fontSize: 14,
        fontWeight: '600',
    },
    signOutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(248, 113, 113, 0.08)',
        borderRadius: 14,
        paddingVertical: 15,
        gap: 10,
    },
    signOutBtnText: {
        color: '#F87171',
        fontSize: 14,
        fontWeight: '600',
    },

    // ─── Ceza Uyarısı
    penaltyBanner: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: 'rgba(248, 113, 113, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(248, 113, 113, 0.2)',
        borderRadius: 16,
        padding: 14,
        marginHorizontal: 16,
        marginBottom: 16,
        gap: 10,
    },
    penaltyTextWrap: {
        flex: 1,
    },
    penaltyTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#F87171',
    },
    penaltyDesc: {
        fontSize: 11,
        color: '#FB923C',
        lineHeight: 16,
        marginTop: 3,
    },
    penaltyClose: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: 'rgba(248, 113, 113, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
