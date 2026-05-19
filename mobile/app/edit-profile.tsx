import { useEffect, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Save, UserCircle } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useUserStore } from '../src/store/userStore';
import { useAuthStore } from '../src/store/authStore';

export default function EditProfileScreen() {
    const router = useRouter();
    const { profile, updateProfile } = useUserStore();
    const { user } = useAuthStore();

    const [fullName, setFullName] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (profile?.full_name) {
            setFullName(profile.full_name);
        }
    }, [profile]);

    const handleSave = async () => {
        if (!fullName.trim() || !user) return;
        setSaving(true);

        try {
            await updateProfile(user.id, { full_name: fullName.trim() });
            Alert.alert('Başarılı', 'Profilin güncellendi!', [
                { text: 'Tamam', onPress: () => router.back() },
            ]);
        } catch (err: any) {
            Alert.alert('Hata', err.message || 'Profil güncellenirken hata oluştu.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            {/* Header */}
            <View style={styles.header}>
                <Pressable style={styles.headerBtn} onPress={() => router.back()}>
                    <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2} />
                </Pressable>
                <Text style={styles.headerTitle}>Profili Düzenle</Text>
                <View style={{ width: 38 }} />
            </View>

            <Animated.View entering={FadeInDown.duration(400)} style={styles.form}>
                {/* Avatar */}
                <View style={styles.avatarSection}>
                    <View style={styles.avatarRing}>
                        <View style={styles.avatar}>
                            <UserCircle size={48} color="#818CF8" strokeWidth={1.2} />
                        </View>
                    </View>
                </View>

                {/* İsim */}
                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Ad Soyad</Text>
                    <TextInput
                        style={styles.input}
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder="Adınız Soyadınız"
                        placeholderTextColor="#404040"
                        autoCapitalize="words"
                    />
                </View>

                {/* Email (sadece gösterim) */}
                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>E-posta</Text>
                    <View style={[styles.input, styles.inputDisabled]}>
                        <Text style={styles.disabledText}>
                            {user?.email || profile?.email || ''}
                        </Text>
                    </View>
                </View>

                {/* Kaydet Butonu */}
                <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    onPress={handleSave}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <>
                            <Save size={18} color="#FFFFFF" strokeWidth={2} />
                            <Text style={styles.saveBtnText}>Kaydet</Text>
                        </>
                    )}
                </Pressable>
            </Animated.View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0D0D14',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 52,
        paddingBottom: 12,
        paddingHorizontal: 16,
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1A1A2E',
    },
    headerBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        flex: 1,
        fontSize: 18,
        fontWeight: '700',
        color: '#FFFFFF',
        textAlign: 'center',
    },
    form: {
        paddingHorizontal: 24,
        paddingTop: 32,
    },
    avatarSection: {
        alignItems: 'center',
        marginBottom: 32,
    },
    avatarRing: {
        width: 96,
        height: 96,
        borderRadius: 48,
        borderWidth: 2,
        borderColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatar: {
        width: 84,
        height: 84,
        borderRadius: 42,
        backgroundColor: '#1A1A2E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#A3A3A3',
        marginBottom: 8,
        marginLeft: 4,
    },
    input: {
        backgroundColor: '#1A1A2E',
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 16,
        color: '#FFFFFF',
        fontSize: 15,
        borderWidth: 1,
        borderColor: '#262640',
    },
    inputDisabled: {
        opacity: 0.5,
    },
    disabledText: {
        color: '#737373',
        fontSize: 15,
    },
    saveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4F46E5',
        borderRadius: 14,
        paddingVertical: 17,
        marginTop: 12,
        gap: 8,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 8,
    },
    saveBtnText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
});
