import { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    StyleSheet,
    Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Landmark, Mail, Lock, UserPlus, Eye, EyeOff, UserCircle } from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useAuthStore } from '../../src/store/authStore';

export default function RegisterScreen() {
    const router = useRouter();
    const { signUp, isLoading, error, clearError } = useAuthStore();

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleRegister = async () => {
        if (!fullName.trim() || !email.trim() || !password) return;
        const result = await signUp(email, password, fullName);

        if (result === 'success') {
            router.replace('/(tabs)' as any);
        } else if (result === 'confirm') {
            Alert.alert(
                'E-posta Doğrulama',
                'Hesabın oluşturuldu! Lütfen e-posta adresine gelen doğrulama linkine tıkla ve ardından giriş yap.',
                [{ text: 'Tamam', onPress: () => router.back() }],
            );
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* ─── Logo & Başlık ─── */}
                <Animated.View entering={FadeIn.duration(800)} style={styles.logoSection}>
                    <View style={styles.logoCircle}>
                        <Landmark size={40} color="#818CF8" strokeWidth={1.5} />
                    </View>
                    <Text style={styles.title}>Hesap Oluştur</Text>
                    <Text style={styles.subtitle}>
                        Müze deneyimini kişiselleştir ve rozetler kazan
                    </Text>
                </Animated.View>

                {/* ─── Form ─── */}
                <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.formSection}>
                    {/* Hata */}
                    {error && (
                        <Animated.View entering={FadeInDown.duration(300)} style={styles.errorBox}>
                            <Text style={styles.errorText}>{error}</Text>
                            <Pressable onPress={clearError}>
                                <Text style={styles.errorDismiss}>✕</Text>
                            </Pressable>
                        </Animated.View>
                    )}

                    {/* İsim */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Ad Soyad</Text>
                        <View style={styles.inputWrap}>
                            <UserCircle size={18} color="#525252" strokeWidth={2} />
                            <TextInput
                                style={styles.input}
                                value={fullName}
                                onChangeText={setFullName}
                                placeholder="Adınız Soyadınız"
                                placeholderTextColor="#404040"
                                autoCapitalize="words"
                            />
                        </View>
                    </View>

                    {/* Email */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>E-posta</Text>
                        <View style={styles.inputWrap}>
                            <Mail size={18} color="#525252" strokeWidth={2} />
                            <TextInput
                                style={styles.input}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="ornek@email.com"
                                placeholderTextColor="#404040"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>
                    </View>

                    {/* Şifre */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Şifre</Text>
                        <View style={styles.inputWrap}>
                            <Lock size={18} color="#525252" strokeWidth={2} />
                            <TextInput
                                style={styles.input}
                                value={password}
                                onChangeText={setPassword}
                                placeholder="En az 6 karakter"
                                placeholderTextColor="#404040"
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <Pressable
                                onPress={() => setShowPassword(!showPassword)}
                                hitSlop={8}
                            >
                                {showPassword ? (
                                    <EyeOff size={18} color="#525252" strokeWidth={2} />
                                ) : (
                                    <Eye size={18} color="#525252" strokeWidth={2} />
                                )}
                            </Pressable>
                        </View>
                    </View>

                    {/* Kayıt Butonu */}
                    <Pressable
                        style={[styles.primaryBtn, isLoading && styles.primaryBtnDisabled]}
                        onPress={handleRegister}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <UserPlus size={18} color="#FFFFFF" strokeWidth={2.5} />
                                <Text style={styles.primaryBtnText}>Kayıt Ol</Text>
                            </>
                        )}
                    </Pressable>
                </Animated.View>

                {/* ─── Alt Link ─── */}
                <Animated.View entering={FadeInDown.delay(400).duration(500)} style={styles.bottomSection}>
                    <Pressable
                        style={styles.linkRow}
                        onPress={() => router.back()}
                    >
                        <Text style={styles.linkText}>Zaten hesabın var mı? </Text>
                        <Text style={styles.linkHighlight}>Giriş Yap</Text>
                    </Pressable>
                </Animated.View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0D0D14',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        justifyContent: 'center',
        paddingVertical: 60,
    },

    // ─── Logo
    logoSection: {
        alignItems: 'center',
        marginBottom: 36,
    },
    logoCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(129, 140, 248, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(129, 140, 248, 0.2)',
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: '#737373',
        textAlign: 'center',
        lineHeight: 20,
    },

    // ─── Form
    formSection: {
        marginBottom: 32,
    },
    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderRadius: 12,
        padding: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
    },
    errorText: {
        flex: 1,
        color: '#F87171',
        fontSize: 13,
        lineHeight: 18,
    },
    errorDismiss: {
        color: '#F87171',
        fontSize: 16,
        paddingLeft: 12,
    },
    inputGroup: {
        marginBottom: 18,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#A3A3A3',
        marginBottom: 8,
        marginLeft: 4,
    },
    inputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 14,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: '#262640',
        gap: 12,
    },
    input: {
        flex: 1,
        color: '#FFFFFF',
        fontSize: 15,
        paddingVertical: 16,
    },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4F46E5',
        borderRadius: 14,
        paddingVertical: 17,
        marginTop: 8,
        gap: 8,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 8,
    },
    primaryBtnDisabled: {
        opacity: 0.6,
    },
    primaryBtnText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },

    // ─── Alt
    bottomSection: {
        alignItems: 'center',
    },
    linkRow: {
        flexDirection: 'row',
    },
    linkText: {
        color: '#737373',
        fontSize: 14,
    },
    linkHighlight: {
        color: '#818CF8',
        fontSize: 14,
        fontWeight: '700',
    },
});
