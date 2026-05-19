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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Landmark, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useAuthStore } from '../../src/store/authStore';

export default function LoginScreen() {
    const router = useRouter();
    const { signIn, isLoading, error, clearError } = useAuthStore();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password) return;
        const success = await signIn(email, password);
        if (success) {
            router.replace('/(tabs)');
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
                    <Text style={styles.appName}>Sesli Müze Rehberi</Text>
                    <Text style={styles.subtitle}>
                        Müzeleri keşfet, eserleri dinle, tarihle konuş
                    </Text>
                </Animated.View>

                {/* ─── Form ─── */}
                <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.formSection}>
                    {/* Hata Mesajı */}
                    {error && (
                        <Animated.View entering={FadeInDown.duration(300)} style={styles.errorBox}>
                            <Text style={styles.errorText}>{error}</Text>
                            <Pressable onPress={clearError}>
                                <Text style={styles.errorDismiss}>✕</Text>
                            </Pressable>
                        </Animated.View>
                    )}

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
                                placeholder="••••••••"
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

                    {/* Giriş Butonu */}
                    <Pressable
                        style={[styles.primaryBtn, isLoading && styles.primaryBtnDisabled]}
                        onPress={handleLogin}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Text style={styles.primaryBtnText}>Giriş Yap</Text>
                                <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
                            </>
                        )}
                    </Pressable>
                </Animated.View>

                {/* ─── Alt Linkler ─── */}
                <Animated.View entering={FadeInDown.delay(400).duration(500)} style={styles.bottomSection}>
                    <Pressable
                        style={styles.linkRow}
                        onPress={() => router.push('/(auth)/register' as any)}
                    >
                        <Text style={styles.linkText}>Hesabın yok mu? </Text>
                        <Text style={styles.linkHighlight}>Kayıt Ol</Text>
                    </Pressable>

                    <View style={styles.divider}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>veya</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    <Pressable
                        style={styles.guestBtn}
                        onPress={() => router.replace('/(tabs)' as any)}
                    >
                        <Text style={styles.guestBtnText}>🏛️ Misafir Olarak Gez</Text>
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
        marginBottom: 40,
    },
    logoCircle: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: 'rgba(129, 140, 248, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(129, 140, 248, 0.2)',
    },
    appName: {
        fontSize: 26,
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

    // ─── Alt Linkler
    bottomSection: {
        alignItems: 'center',
    },
    linkRow: {
        flexDirection: 'row',
        marginBottom: 24,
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
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginBottom: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#1A1A2E',
    },
    dividerText: {
        color: '#525252',
        fontSize: 12,
        paddingHorizontal: 16,
    },
    guestBtn: {
        backgroundColor: '#1A1A2E',
        borderRadius: 14,
        paddingVertical: 15,
        width: '100%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#262640',
    },
    guestBtnText: {
        color: '#A3A3A3',
        fontSize: 14,
        fontWeight: '600',
    },
});
