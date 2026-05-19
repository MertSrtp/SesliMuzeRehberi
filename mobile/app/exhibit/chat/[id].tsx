import { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    ActivityIndicator,
    Keyboard,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    ArrowLeft,
    Send,
    Sparkles,
    Bot,
    User,
} from 'lucide-react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
    FadeIn,
    FadeInDown,
} from 'react-native-reanimated';
import { supabase } from '../../../src/lib/supabase';
import { askToExhibit, type ChatMessage } from '../../../src/lib/aiService';

// ─── Düşünüyor Animasyonu ─────────────────────────────
function ThinkingBubble() {
    const opacity = useSharedValue(0.4);

    useEffect(() => {
        opacity.value = withRepeat(
            withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
            -1,
            true,
        );
    }, []);

    const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

    return (
        <Animated.View entering={FadeIn.duration(300)} style={msgStyles.aiRow}>
            <View style={msgStyles.aiAvatar}>
                <Bot size={16} color="#818CF8" strokeWidth={2} />
            </View>
            <Animated.View style={[msgStyles.aiBubble, animStyle]}>
                <Text style={msgStyles.thinkingText}>Rehber düşünüyor...</Text>
                <View style={msgStyles.dotsRow}>
                    <View style={[msgStyles.dot, { opacity: 0.4 }]} />
                    <View style={[msgStyles.dot, { opacity: 0.7 }]} />
                    <View style={msgStyles.dot} />
                </View>
            </Animated.View>
        </Animated.View>
    );
}

// ─── Mesaj Baloncuğu ───────────────────────────────────
function MessageBubble({ msg, index }: { msg: ChatMessage; index: number }) {
    const isUser = msg.role === 'user';

    return (
        <Animated.View
            entering={FadeInDown.delay(index * 50).duration(300)}
            style={isUser ? msgStyles.userRow : msgStyles.aiRow}
        >
            {!isUser && (
                <View style={msgStyles.aiAvatar}>
                    <Bot size={16} color="#818CF8" strokeWidth={2} />
                </View>
            )}
            <View style={isUser ? msgStyles.userBubble : msgStyles.aiBubble}>
                <Text style={isUser ? msgStyles.userText : msgStyles.aiText}>
                    {msg.content}
                </Text>
            </View>
            {isUser && (
                <View style={msgStyles.userAvatar}>
                    <User size={16} color="#F97316" strokeWidth={2} />
                </View>
            )}
        </Animated.View>
    );
}

const msgStyles = StyleSheet.create({
    userRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'flex-end',
        marginBottom: 12,
        paddingHorizontal: 16,
        gap: 8,
    },
    aiRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        marginBottom: 12,
        paddingHorizontal: 16,
        gap: 8,
    },
    userBubble: {
        backgroundColor: '#4F46E5',
        borderRadius: 20,
        borderBottomRightRadius: 6,
        paddingHorizontal: 16,
        paddingVertical: 12,
        maxWidth: '75%',
    },
    aiBubble: {
        backgroundColor: '#1E1E36',
        borderRadius: 20,
        borderBottomLeftRadius: 6,
        paddingHorizontal: 16,
        paddingVertical: 12,
        maxWidth: '75%',
    },
    userText: {
        color: '#FFFFFF',
        fontSize: 14,
        lineHeight: 21,
    },
    aiText: {
        color: '#E5E5E5',
        fontSize: 14,
        lineHeight: 21,
    },
    userAvatar: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#2A1A0E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    aiAvatar: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#1A1A2E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thinkingText: {
        color: '#818CF8',
        fontSize: 13,
        fontStyle: 'italic',
    },
    dotsRow: {
        flexDirection: 'row',
        gap: 4,
        marginTop: 6,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#818CF8',
    },
});

// ─── Ana Ekran ─────────────────────────────────────────
export default function ChatScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const scrollRef = useRef<ScrollView>(null);

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const [context, setContext] = useState('');
    const [exhibitTitle, setExhibitTitle] = useState('');

    // Eser verisini çek
    useEffect(() => {
        if (!id) return;

        async function fetchExhibit() {
            const { data } = await supabase
                .from('exhibits')
                .select('title, long_text, description')
                .eq('id', id)
                .single();

            if (data) {
                setExhibitTitle(data.title || 'Eser');
                setContext(data.long_text || data.description || '');
            }
        }

        fetchExhibit();
    }, [id]);

    // Mesaj gönder
    const sendMessage = async () => {
        const trimmed = input.trim();
        if (!trimmed || isThinking) return;

        Keyboard.dismiss();
        const userMsg: ChatMessage = { role: 'user', content: trimmed };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setIsThinking(true);

        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

        try {
            const reply = await askToExhibit(trimmed, context);
            const aiMsg: ChatMessage = { role: 'assistant', content: reply };
            setMessages((prev) => [...prev, aiMsg]);
        } catch (err: any) {
            const errMsg: ChatMessage = {
                role: 'assistant',
                content: `⚠️ ${err.message}`,
            };
            setMessages((prev) => [...prev, errMsg]);
        } finally {
            setIsThinking(false);
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={0}
        >
            {/* ─── Header ─── */}
            <View style={styles.header}>
                <Pressable style={styles.headerBtn} onPress={() => router.back()}>
                    <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2} />
                </Pressable>
                <View style={styles.headerCenter}>
                    <Sparkles size={16} color="#818CF8" strokeWidth={2} />
                    <Text style={styles.headerTitle} numberOfLines={1}>
                        {exhibitTitle}
                    </Text>
                </View>
                <View style={{ width: 38 }} />
            </View>

            {/* ─── Mesajlar ─── */}
            <ScrollView
                ref={scrollRef}
                style={styles.messageList}
                contentContainerStyle={styles.messageListContent}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
                {messages.length === 0 && !isThinking && (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIcon}>
                            <Sparkles size={32} color="#818CF8" strokeWidth={1.5} />
                        </View>
                        <Text style={styles.emptyTitle}>Eserle Konuş</Text>
                        <Text style={styles.emptyText}>
                            Bu eser hakkında merak ettiğin her şeyi sorabilirsin.
                            {'\n'}Yapay zeka rehberin sana yardımcı olacak.
                        </Text>
                        <View style={styles.suggestionList}>
                            {[
                                'Bu eser hangi dönemde yapıldı?',
                                'Eserin hikayesini anlat',
                                'Sanatçısı kimdir?',
                            ].map((s, i) => (
                                <Pressable
                                    key={i}
                                    style={styles.suggestionChip}
                                    onPress={() => setInput(s)}
                                >
                                    <Text style={styles.suggestionText}>{s}</Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>
                )}

                {messages.map((msg, i) => (
                    <MessageBubble key={i} msg={msg} index={i} />
                ))}

                {isThinking && <ThinkingBubble />}
            </ScrollView>

            {/* ─── Input Bar ─── */}
            <View style={styles.inputBar}>
                <TextInput
                    style={styles.input}
                    value={input}
                    onChangeText={setInput}
                    placeholder="Bir soru sor..."
                    placeholderTextColor="#525252"
                    multiline
                    maxLength={500}
                    onSubmitEditing={sendMessage}
                    blurOnSubmit={false}
                />
                <Pressable
                    style={[
                        styles.sendBtn,
                        (!input.trim() || isThinking) && styles.sendBtnDisabled,
                    ]}
                    onPress={sendMessage}
                    disabled={!input.trim() || isThinking}
                >
                    {isThinking ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <Send size={18} color="#FFFFFF" strokeWidth={2} />
                    )}
                </Pressable>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0D0D14',
    },

    // ─── Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 52,
        paddingBottom: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#1A1A2E',
        gap: 12,
    },
    headerBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerCenter: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
        flex: 1,
    },

    // ─── Messages
    messageList: {
        flex: 1,
    },
    messageListContent: {
        paddingVertical: 16,
    },

    // ─── Empty State
    emptyState: {
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: 32,
    },
    emptyIcon: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(129,140,248,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 14,
        color: '#737373',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    suggestionList: {
        width: '100%',
        gap: 8,
    },
    suggestionChip: {
        backgroundColor: '#1A1A2E',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#262640',
    },
    suggestionText: {
        color: '#A5B4FC',
        fontSize: 13,
        fontWeight: '500',
    },

    // ─── Input Bar
    inputBar: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingBottom: Platform.OS === 'ios' ? 32 : 16,
        borderTopWidth: 1,
        borderTopColor: '#1A1A2E',
        backgroundColor: '#0D0D14',
        gap: 10,
    },
    input: {
        flex: 1,
        backgroundColor: '#1A1A2E',
        borderRadius: 20,
        paddingHorizontal: 18,
        paddingVertical: 12,
        color: '#FFFFFF',
        fontSize: 14,
        maxHeight: 100,
        borderWidth: 1,
        borderColor: '#262640',
    },
    sendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendBtnDisabled: {
        backgroundColor: '#2A2A3E',
    },
});
