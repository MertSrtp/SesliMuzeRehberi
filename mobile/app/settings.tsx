import { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
    Alert,
    Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
    ArrowLeft,
    User,
    Globe,
    Trash2,
    LogOut,
    ChevronRight,
    HardDrive,
    Shield,
    Info,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '../src/store/authStore';
import { useUserStore } from '../src/store/userStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SettingsScreen() {
    const router = useRouter();
    const { user, signOut } = useAuthStore();
    const { profile } = useUserStore();

    const [selectedLang, setSelectedLang] = useState<'tr' | 'en'>('tr');

    const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Ziyaretçi';
    const initials = displayName.slice(0, 2).toUpperCase();

    const handleSignOut = () => {
        Alert.alert(
            'Çıkış Yap',
            'Oturumunuzdan çıkmak istediğinize emin misiniz?',
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Çıkış',
                    style: 'destructive',
                    onPress: async () => {
                        await signOut();
                        router.replace('/(auth)/login' as any);
                    },
                },
            ],
        );
    };

    const handleClearCache = () => {
        Alert.alert(
            'Önbelleği Temizle',
            'İndirilen tüm ses dosyaları silinecek. Bu işlem geri alınamaz.',
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Temizle',
                    style: 'destructive',
                    onPress: () => {
                        Alert.alert('Başarılı', 'Ses önbelleği temizlendi.');
                    },
                },
            ],
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                    <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2} />
                </Pressable>
                <Text style={styles.headerTitle}>Ayarlar</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Profil Özeti ── */}
                <Animated.View entering={FadeInDown.duration(400)} style={styles.profileCard}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{initials}</Text>
                    </View>
                    <View style={styles.profileInfo}>
                        <Text style={styles.profileName}>{displayName}</Text>
                        <Text style={styles.profileEmail}>{user?.email || ''}</Text>
                    </View>
                    <Pressable
                        style={styles.editProfileBtn}
                        onPress={() => router.push('/edit-profile' as any)}
                    >
                        <Text style={styles.editProfileText}>Düzenle</Text>
                    </Pressable>
                </Animated.View>

                {/* ── Uygulama Ayarları ── */}
                <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.section}>
                    <Text style={styles.sectionTitle}>Uygulama</Text>

                    {/* Dil Seçimi */}
                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.iconWrap, { backgroundColor: 'rgba(79, 70, 229, 0.12)' }]}>
                                <Globe size={18} color="#818CF8" strokeWidth={1.5} />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Dil</Text>
                                <Text style={styles.settingDesc}>Uygulama dilini seç</Text>
                            </View>
                        </View>
                        <View style={styles.langToggle}>
                            <Pressable
                                style={[
                                    styles.langOption,
                                    selectedLang === 'tr' && styles.langOptionActive,
                                ]}
                                onPress={() => setSelectedLang('tr')}
                            >
                                <Text
                                    style={[
                                        styles.langText,
                                        selectedLang === 'tr' && styles.langTextActive,
                                    ]}
                                >
                                    TR
                                </Text>
                            </Pressable>
                            <Pressable
                                style={[
                                    styles.langOption,
                                    selectedLang === 'en' && styles.langOptionActive,
                                ]}
                                onPress={() => setSelectedLang('en')}
                            >
                                <Text
                                    style={[
                                        styles.langText,
                                        selectedLang === 'en' && styles.langTextActive,
                                    ]}
                                >
                                    EN
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* Ses Önbelleğini Temizle */}
                    <Pressable style={styles.settingItem} onPress={handleClearCache}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.iconWrap, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                                <HardDrive size={18} color="#F59E0B" strokeWidth={1.5} />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Ses Önbelleği</Text>
                                <Text style={styles.settingDesc}>İndirilen ses dosyalarını temizle</Text>
                            </View>
                        </View>
                        <Trash2 size={16} color="#737373" strokeWidth={1.5} />
                    </Pressable>
                </Animated.View>

                {/* ── Hakkında ── */}
                <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.section}>
                    <Text style={styles.sectionTitle}>Hakkında</Text>

                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.iconWrap, { backgroundColor: 'rgba(34, 197, 94, 0.12)' }]}>
                                <Info size={18} color="#22C55E" strokeWidth={1.5} />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Versiyon</Text>
                                <Text style={styles.settingDesc}>1.0.0 (Build 1)</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.iconWrap, { backgroundColor: 'rgba(129, 140, 248, 0.12)' }]}>
                                <Shield size={18} color="#818CF8" strokeWidth={1.5} />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Gizlilik Politikası</Text>
                                <Text style={styles.settingDesc}>Veri kullanımı hakkında bilgi</Text>
                            </View>
                        </View>
                        <ChevronRight size={16} color="#737373" strokeWidth={1.5} />
                    </View>
                </Animated.View>

                {/* ── Çıkış Yap ── */}
                <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.section}>
                    <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
                        <LogOut size={18} color="#F87171" strokeWidth={1.5} />
                        <Text style={styles.signOutText}>Oturumu Kapat</Text>
                    </Pressable>
                </Animated.View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111111',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 56,
        paddingBottom: 16,
        paddingHorizontal: 16,
        backgroundColor: '#0D0D14',
        borderBottomWidth: 1,
        borderBottomColor: '#1A1A2E',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#1A1A2E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 40,
    },

    // ── Profil Kartı
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 20,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#262640',
    },
    avatar: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    profileInfo: {
        flex: 1,
        marginLeft: 14,
    },
    profileName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    profileEmail: {
        fontSize: 12,
        color: '#737373',
        marginTop: 2,
    },
    editProfileBtn: {
        backgroundColor: 'rgba(79, 70, 229, 0.12)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
    },
    editProfileText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#818CF8',
    },

    // ── Bölümler
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#737373',
        textTransform: 'uppercase',
        letterSpacing: 1.2,
        marginBottom: 10,
        marginLeft: 4,
    },

    // ── Ayar Satırı
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#262640',
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 12,
    },
    iconWrap: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    settingLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    settingDesc: {
        fontSize: 11,
        color: '#737373',
        marginTop: 1,
    },

    // ── Dil Toggle
    langToggle: {
        flexDirection: 'row',
        backgroundColor: '#0D0D14',
        borderRadius: 10,
        padding: 3,
    },
    langOption: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },
    langOptionActive: {
        backgroundColor: '#4F46E5',
    },
    langText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#737373',
    },
    langTextActive: {
        color: '#FFFFFF',
    },

    // ── Çıkış Butonu
    signOutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(248, 113, 113, 0.08)',
        borderRadius: 16,
        paddingVertical: 16,
        gap: 10,
        borderWidth: 1,
        borderColor: 'rgba(248, 113, 113, 0.15)',
    },
    signOutText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#F87171',
    },
});
