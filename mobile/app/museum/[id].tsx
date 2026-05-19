import { useEffect, useState } from 'react';
import {
    View,
    Text,
    Image,
    Pressable,
    FlatList,
    Dimensions,
    StyleSheet,
    Modal,
    TextInput,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Headphones, Star } from 'lucide-react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useAnimatedScrollHandler,
    interpolate,
    Extrapolation,
} from 'react-native-reanimated';
import { useMuseumStore } from '../../src/store/museumStore';
import { useExhibitStore } from '../../src/store/exhibitStore';
import { useCommentStore } from '../../src/store/commentStore';
import type { ApprovedComment } from '../../src/store/commentStore';
import { useAuthStore } from '../../src/store/authStore';
import StarRating from '../../src/components/StarRating';
import Skeleton from '../../src/components/ui/Skeleton';
import type { Exhibit } from '../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HEADER_HEIGHT = 320;

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

// ─── Eser Kartı ────────────────────────────────────────
function ExhibitCard({
    exhibit,
    index,
}: {
    exhibit: Exhibit;
    index: number;
}) {
    const router = useRouter();

    return (
        <Pressable
            style={styles.exhibitCard}
            onPress={() => router.push(`/exhibit/${exhibit.id}` as any)}
        >
            {/* Sol: Sıra Numarası */}
            <View style={styles.indexCircle}>
                <Text style={styles.indexText}>{index + 1}</Text>
            </View>

            {/* Orta: Eser Görseli */}
            <View style={styles.exhibitImageWrap}>
                <Image
                    source={{
                        uri:
                            exhibit.image_url ||
                            'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&q=80',
                    }}
                    style={styles.exhibitImage}
                    resizeMode="cover"
                />
            </View>

            {/* Sağ: Bilgiler */}
            <View style={styles.exhibitInfo}>
                <Text style={styles.exhibitTitle} numberOfLines={2}>
                    {exhibit.title}
                </Text>
                {exhibit.description ? (
                    <Text style={styles.exhibitDescription} numberOfLines={1}>
                        {exhibit.description}
                    </Text>
                ) : null}
            </View>

            {/* Sağ uç: Kulaklık ikonu */}
            <View style={styles.playHint}>
                <Headphones size={16} color="#818CF8" strokeWidth={1.8} />
            </View>
        </Pressable>
    );
}

// ─── Eser Skeleton ─────────────────────────────────────
function ExhibitSkeleton() {
    return (
        <View style={styles.exhibitCard}>
            <View style={[styles.indexCircle, { backgroundColor: '#2A2A3E' }]}>
                <Skeleton width={16} height={16} borderRadius={8} />
            </View>
            <View style={styles.exhibitImageWrap}>
                <Skeleton width={64} height={64} borderRadius={12} />
            </View>
            <View style={[styles.exhibitInfo, { gap: 8 }]}>
                <Skeleton width="80%" height={16} />
                <Skeleton width="50%" height={12} />
            </View>
        </View>
    );
}

// ─── Ana Sayfa ─────────────────────────────────────────
export default function MuseumDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const scrollY = useSharedValue(0);

    const museums = useMuseumStore((s) => s.museums);
    const museum = museums.find((m) => m.id === id);

    const { exhibits, isLoading, error, fetchExhibitsByMuseum } =
        useExhibitStore();
    const { submitComment, isSubmitting, fetchApprovedComments, approvedComments, isLoadingApproved } = useCommentStore();
    const { user } = useAuthStore();

    const [showReview, setShowReview] = useState(false);
    const [reviewRating, setReviewRating] = useState(0);
    const [reviewComment, setReviewComment] = useState('');

    useEffect(() => {
        if (id) {
            fetchExhibitsByMuseum(id);
            fetchApprovedComments(id);
        }
    }, [id]);

    const handleSubmitReview = async () => {
        if (!reviewRating || !user || !id) return;

        const success = await submitComment(
            id,
            reviewRating,
            reviewComment,
            user.id,
        );

        if (success) {
            setShowReview(false);
            setReviewRating(0);
            setReviewComment('');
            Alert.alert(
                '✅ Yorumun Alındı!',
                'Moderatör onayından sonra yayınlanacaktır. Teşekkürler!',
            );
        } else {
            Alert.alert('Hata', 'Yorum gönderilirken bir sorun oluştu.');
        }
    };

    // Parallax animasyonu
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
        },
    });

    const headerAnimatedStyle = useAnimatedStyle(() => ({
        transform: [
            {
                translateY: interpolate(
                    scrollY.value,
                    [-HEADER_HEIGHT, 0, HEADER_HEIGHT],
                    [-HEADER_HEIGHT / 2, 0, HEADER_HEIGHT * 0.4],
                    Extrapolation.CLAMP,
                ),
            },
            {
                scale: interpolate(
                    scrollY.value,
                    [-HEADER_HEIGHT, 0],
                    [1.8, 1],
                    Extrapolation.CLAMP,
                ),
            },
        ],
    }));

    const overlayAnimatedStyle = useAnimatedStyle(() => ({
        opacity: interpolate(
            scrollY.value,
            [0, HEADER_HEIGHT * 0.6],
            [0, 0.7],
            Extrapolation.CLAMP,
        ),
    }));

    const coverUrl =
        museum?.cover_image_url ||
        'https://images.unsplash.com/photo-1554907984-15263bfd63bd?w=800&q=80';

    return (
        <View style={styles.container}>
            {/* ─── Parallax Kapak ─── */}
            <Animated.View style={[styles.headerImageWrap, headerAnimatedStyle]}>
                <Image
                    source={{ uri: coverUrl }}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="cover"
                />
                <LinearGradient
                    colors={['rgba(0,0,0,0.3)', 'transparent', 'rgba(17,17,17,1)']}
                    locations={[0, 0.4, 1]}
                    style={StyleSheet.absoluteFillObject}
                />
            </Animated.View>

            {/* ─── Scroll Overlay ─── */}
            <Animated.View
                style={[
                    StyleSheet.absoluteFillObject,
                    { backgroundColor: '#111111', zIndex: 1 },
                    overlayAnimatedStyle,
                ]}
                pointerEvents="none"
            />

            {/* ─── Geri Butonu ─── */}
            <Pressable style={styles.backButton} onPress={() => router.back()}>
                <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2} />
            </Pressable>

            {/* ─── İçerik ─── */}
            <AnimatedFlatList
                data={exhibits}
                keyExtractor={(item: any) => item.id}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
                ListHeaderComponent={
                    <View style={styles.contentHeader}>
                        {/* Müze Adı & Açıklama */}
                        <Text style={styles.museumName}>
                            {museum?.name || 'Müze'}
                        </Text>
                        {museum?.description ? (
                            <Text style={styles.museumDescription}>
                                {museum.description}
                            </Text>
                        ) : null}

                        {/* Eserler Bölüm Başlığı */}
                        <View style={styles.sectionHeader}>
                            <View style={styles.sectionDot} />
                            <Text style={styles.sectionTitle}>Eserler</Text>
                            <Text style={styles.sectionCount}>
                                {isLoading ? '...' : `${exhibits.length} eser`}
                            </Text>
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    isLoading ? (
                        <View style={{ paddingHorizontal: 16 }}>
                            {[1, 2, 3, 4, 5].map((i) => (
                                <ExhibitSkeleton key={i} />
                            ))}
                        </View>
                    ) : error ? (
                        <View style={styles.emptyWrap}>
                            <Text style={styles.errorText}>{error}</Text>
                            <Pressable
                                onPress={() => id && fetchExhibitsByMuseum(id)}
                                style={styles.retryButton}
                            >
                                <Text style={styles.retryText}>Tekrar Dene</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.emptyWrap}>
                            <Text style={styles.emptyText}>
                                Bu müzede henüz eser eklenmemiş.
                            </Text>
                        </View>
                    )
                }
                renderItem={({ item, index }: { item: any; index: number }) => (
                    <ExhibitCard exhibit={item as Exhibit} index={index} />
                )}
                ListFooterComponent={
                    <View>
                        {/* ─── Ziyaretçi Yorumları ─── */}
                        <View style={styles.commentsSection}>
                            <View style={styles.sectionHeader}>
                                <View style={[styles.sectionDot, { backgroundColor: '#F59E0B' }]} />
                                <Text style={styles.sectionTitle}>Ziyaretçi Yorumları</Text>
                                <Text style={styles.sectionCount}>
                                    {isLoadingApproved ? '...' : `${approvedComments.length} yorum`}
                                </Text>
                            </View>

                            {isLoadingApproved ? (
                                <View style={{ gap: 12 }}>
                                    {[1, 2, 3].map((i) => (
                                        <View key={i} style={styles.commentCard}>
                                            <Skeleton width={40} height={40} borderRadius={20} />
                                            <View style={{ flex: 1, gap: 8, marginLeft: 12 }}>
                                                <Skeleton width="60%" height={14} />
                                                <Skeleton width="90%" height={12} />
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            ) : approvedComments.length === 0 ? (
                                <View style={styles.emptyCommentsWrap}>
                                    <Text style={styles.emptyText}>Henüz onaylı yorum bulunmuyor.</Text>
                                </View>
                            ) : (
                                <View style={{ gap: 12 }}>
                                    {approvedComments.map((comment: ApprovedComment) => (
                                        <View key={comment.id} style={styles.commentCard}>
                                            <View style={styles.commentAvatar}>
                                                <Text style={styles.commentAvatarText}>
                                                    {(comment.profiles?.full_name || 'U')[0].toUpperCase()}
                                                </Text>
                                            </View>
                                            <View style={styles.commentContent}>
                                                <View style={styles.commentHeader}>
                                                    <Text style={styles.commentUser}>
                                                        {comment.profiles?.full_name || 'Ziyaretçi'}
                                                    </Text>
                                                    <View style={styles.commentStars}>
                                                        {Array.from({ length: 5 }, (_, i) => (
                                                            <Star
                                                                key={i}
                                                                size={12}
                                                                color={i < (comment.rating || 0) ? '#F59E0B' : '#333'}
                                                                fill={i < (comment.rating || 0) ? '#F59E0B' : 'transparent'}
                                                                strokeWidth={1.5}
                                                            />
                                                        ))}
                                                    </View>
                                                </View>
                                                {comment.content ? (
                                                    <Text style={styles.commentText} numberOfLines={3}>
                                                        {comment.content}
                                                    </Text>
                                                ) : null}
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>

                        {/* ─── Değerlendirme Butonu ─── */}
                        {exhibits.length > 0 ? (
                            <Pressable
                                style={styles.reviewBtn}
                                onPress={() => setShowReview(true)}
                            >
                                <Star size={18} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
                                <Text style={styles.reviewBtnText}>Müzeyi Değerlendir</Text>
                            </Pressable>
                        ) : null}
                    </View>
                }
            />

            {/* ─── Yorum Modalı ─── */}
            <Modal
                visible={showReview}
                transparent
                animationType="slide"
                onRequestClose={() => setShowReview(false)}
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Pressable
                        style={styles.modalDismiss}
                        onPress={() => setShowReview(false)}
                    />
                    <View style={styles.modalSheet}>
                        <View style={styles.modalHandle} />
                        <Text style={styles.modalTitle}>⭐ Müzeyi Değerlendir</Text>
                        <Text style={styles.modalSubtitle}>
                            {museum?.name || 'Müze'}
                        </Text>

                        {/* Yıldızlar */}
                        <View style={styles.starsWrap}>
                            <StarRating
                                rating={reviewRating}
                                onRate={setReviewRating}
                                size={36}
                            />
                            <Text style={styles.ratingHint}>
                                {reviewRating === 0
                                    ? 'Puan vermek için dokun'
                                    : `${reviewRating}/5 yıldız`}
                            </Text>
                        </View>

                        {/* Yorum */}
                        <TextInput
                            style={styles.commentInput}
                            value={reviewComment}
                            onChangeText={setReviewComment}
                            placeholder="Düşüncelerinizi paylaşın..."
                            placeholderTextColor="#525252"
                            multiline
                            maxLength={500}
                            textAlignVertical="top"
                        />

                        {/* Gönder */}
                        <Pressable
                            style={[
                                styles.submitBtn,
                                (!reviewRating || isSubmitting) && styles.submitBtnDisabled,
                            ]}
                            onPress={handleSubmitReview}
                            disabled={!reviewRating || isSubmitting}
                        >
                            {isSubmitting ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.submitBtnText}>Gönder</Text>
                            )}
                        </Pressable>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111111',
    },

    // ─── Header / Parallax
    headerImageWrap: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: HEADER_HEIGHT,
        zIndex: 0,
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
        backgroundColor: 'rgba(0,0,0,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ─── İçerik Başlığı
    contentHeader: {
        paddingTop: HEADER_HEIGHT - 40,
        paddingHorizontal: 20,
        paddingBottom: 8,
    },
    museumName: {
        fontSize: 28,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    museumDescription: {
        fontSize: 14,
        lineHeight: 22,
        color: '#A3A3A3',
        marginBottom: 24,
    },

    // ─── Bölüm Başlığı
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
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
    },

    // ─── Eser Kartı
    exhibitCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 16,
        marginBottom: 12,
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        padding: 12,
    },
    indexCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#262640',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    indexText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#818CF8',
    },
    exhibitImageWrap: {
        width: 64,
        height: 64,
        borderRadius: 12,
        overflow: 'hidden',
        marginRight: 12,
    },
    exhibitImage: {
        width: '100%',
        height: '100%',
    },
    exhibitInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    exhibitTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    exhibitDescription: {
        fontSize: 12,
        color: '#737373',
    },
    playHint: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(129, 140, 248, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 8,
    },

    // ─── Boş / Hata
    emptyWrap: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    errorText: {
        fontSize: 14,
        color: '#F87171',
    },
    retryButton: {
        marginTop: 16,
        backgroundColor: '#4F46E5',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
    },
    retryText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 14,
    },
    emptyText: {
        fontSize: 14,
        color: '#737373',
    },

    // ─── Değerlendir Butonu
    reviewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 16,
        marginTop: 24,
        marginBottom: 16,
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        paddingVertical: 16,
        gap: 10,
        borderWidth: 1,
        borderColor: '#262640',
    },
    reviewBtnText: {
        color: '#F59E0B',
        fontSize: 14,
        fontWeight: '600',
    },

    // ─── Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalDismiss: {
        flex: 1,
    },
    modalSheet: {
        backgroundColor: '#151520',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: 40,
    },
    modalHandle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#2A2A3E',
        alignSelf: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 4,
    },
    modalSubtitle: {
        fontSize: 13,
        color: '#737373',
        textAlign: 'center',
        marginBottom: 24,
    },
    starsWrap: {
        alignItems: 'center',
        marginBottom: 20,
        gap: 8,
    },
    ratingHint: {
        fontSize: 12,
        color: '#737373',
    },
    commentInput: {
        backgroundColor: '#1A1A2E',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#262640',
        color: '#FFFFFF',
        fontSize: 14,
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 14,
        minHeight: 100,
        marginBottom: 16,
    },
    submitBtn: {
        backgroundColor: '#4F46E5',
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    submitBtnDisabled: {
        opacity: 0.5,
    },
    submitBtnText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },

    // ─── Ziyaretçi Yorumları
    commentsSection: {
        paddingHorizontal: 20,
        marginTop: 32,
    },
    commentCard: {
        flexDirection: 'row',
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        padding: 14,
        alignItems: 'flex-start',
    },
    commentAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#262640',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    commentAvatarText: {
        color: '#818CF8',
        fontSize: 15,
        fontWeight: '700',
    },
    commentContent: {
        flex: 1,
    },
    commentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    commentUser: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    commentStars: {
        flexDirection: 'row',
        gap: 2,
    },
    commentText: {
        color: '#A3A3A3',
        fontSize: 13,
        lineHeight: 20,
    },
    emptyCommentsWrap: {
        alignItems: 'center',
        paddingVertical: 24,
    },
});
