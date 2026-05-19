import { useEffect, useState, useMemo } from 'react';
import {
    View,
    Text,
    FlatList,
    Image,
    Pressable,
    TextInput,
    Dimensions,
    StyleSheet,
    ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
    Search,
    MapPin,
    ChevronRight,
    Landmark,
} from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useMuseumStore } from '../../src/store/museumStore';
import { MuseumCardSkeleton } from '../../src/components/ui/Skeleton';
import type { Museum } from '../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FEATURED_WIDTH = SCREEN_WIDTH * 0.78;
const FEATURED_HEIGHT = 220;

// ─── Öne Çıkan Kart ────────────────────────────────────
function FeaturedCard({ museum }: { museum: Museum }) {
    const router = useRouter();

    return (
        <Pressable
            style={styles.featuredCard}
            onPress={() => router.push(`/museum/${museum.id}` as any)}
        >
            <Image
                source={{
                    uri:
                        museum.cover_image_url ||
                        'https://images.unsplash.com/photo-1554907984-15263bfd63bd?w=800&q=80',
                }}
                style={StyleSheet.absoluteFillObject}
                resizeMode="cover"
            />
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.85)']}
                style={styles.featuredGradient}
            >
                <View style={styles.featuredBadge}>
                    <Landmark size={10} color="#F59E0B" strokeWidth={2.5} />
                    <Text style={styles.featuredBadgeText}>Öne Çıkan</Text>
                </View>
                <Text style={styles.featuredName} numberOfLines={1}>
                    {museum.name}
                </Text>
                {museum.city ? (
                    <View style={styles.featuredLocation}>
                        <MapPin size={11} color="#A3A3A3" strokeWidth={2} />
                        <Text style={styles.featuredCity}>{museum.city}</Text>
                    </View>
                ) : null}
            </LinearGradient>
        </Pressable>
    );
}

// ─── Kompakt Müze Satırı ────────────────────────────────
function MuseumRow({ museum, index }: { museum: Museum; index: number }) {
    const router = useRouter();

    return (
        <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
            <Pressable
                style={styles.museumRow}
                onPress={() => router.push(`/museum/${museum.id}` as any)}
            >
                <Image
                    source={{
                        uri:
                            museum.cover_image_url ||
                            'https://images.unsplash.com/photo-1554907984-15263bfd63bd?w=300&q=80',
                    }}
                    style={styles.rowThumb}
                    resizeMode="cover"
                />
                <View style={styles.rowInfo}>
                    <Text style={styles.rowName} numberOfLines={1}>
                        {museum.name}
                    </Text>
                    {museum.city ? (
                        <View style={styles.rowLocation}>
                            <MapPin size={11} color="#737373" strokeWidth={2} />
                            <Text style={styles.rowCity}>{museum.city}</Text>
                        </View>
                    ) : null}
                    {museum.description ? (
                        <Text style={styles.rowDesc} numberOfLines={1}>
                            {museum.description}
                        </Text>
                    ) : null}
                </View>
                <ChevronRight size={18} color="#404040" strokeWidth={2} />
            </Pressable>
        </Animated.View>
    );
}

// ─── Ana Ekran ──────────────────────────────────────────
export default function HomeScreen() {
    const router = useRouter();
    const { museums, isLoading, error, fetchMuseums } = useMuseumStore();
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchMuseums();
    }, []);

    // Filtreleme
    const filteredMuseums = useMemo(() => {
        if (!searchQuery.trim()) return museums;
        const q = searchQuery.toLowerCase();
        return museums.filter(
            (m) =>
                m.name?.toLowerCase().includes(q) ||
                m.city?.toLowerCase().includes(q) ||
                m.description?.toLowerCase().includes(q),
        );
    }, [museums, searchQuery]);

    const featured = museums.slice(0, 3);
    const isSearching = searchQuery.trim().length > 0;

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                stickyHeaderIndices={[0]}
            >
                {/* ─── Search Bar ─── */}
                <View style={styles.searchSection}>
                    <View style={styles.searchBar}>
                        <Search size={18} color="#525252" strokeWidth={2} />
                        <TextInput
                            style={styles.searchInput}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="Müze veya şehir ara..."
                            placeholderTextColor="#404040"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>
                </View>

                {/* ─── İçerik ─── */}
                {isLoading ? (
                    <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
                        <MuseumCardSkeleton />
                        <MuseumCardSkeleton />
                        <MuseumCardSkeleton />
                    </View>
                ) : error ? (
                    <View style={styles.errorWrap}>
                        <Text style={styles.errorText}>{error}</Text>
                        <Pressable onPress={fetchMuseums} style={styles.retryBtn}>
                            <Text style={styles.retryText}>Tekrar Dene</Text>
                        </Pressable>
                    </View>
                ) : (
                    <>
                        {/* ─── Öne Çıkanlar (Arama yoksa göster) ─── */}
                        {!isSearching && featured.length > 0 && (
                            <Animated.View entering={FadeIn.duration(500)}>
                                <View style={styles.sectionRow}>
                                    <Text style={styles.sectionTitle}>✨ Öne Çıkanlar</Text>
                                </View>
                                <FlatList
                                    data={featured}
                                    keyExtractor={(item) => item.id}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.featuredList}
                                    snapToInterval={FEATURED_WIDTH + 12}
                                    decelerationRate="fast"
                                    renderItem={({ item }) => <FeaturedCard museum={item} />}
                                />
                            </Animated.View>
                        )}

                        {/* ─── Tüm Müzeler / Arama Sonuçları ─── */}
                        <View style={styles.sectionRow}>
                            <Text style={styles.sectionTitle}>
                                {isSearching ? '🔍 Sonuçlar' : '🏛️ Tüm Müzeler'}
                            </Text>
                            <Text style={styles.sectionCount}>
                                {filteredMuseums.length} müze
                            </Text>
                        </View>

                        {filteredMuseums.length === 0 ? (
                            <View style={styles.emptyWrap}>
                                <Search size={32} color="#2A2A3E" strokeWidth={1.5} />
                                <Text style={styles.emptyText}>
                                    "{searchQuery}" ile eşleşen müze bulunamadı.
                                </Text>
                            </View>
                        ) : (
                            filteredMuseums.map((museum, i) => (
                                <MuseumRow key={museum.id} museum={museum} index={i} />
                            ))
                        )}
                    </>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111111',
    },
    scrollContent: {
        paddingBottom: 24,
    },

    // ─── Search
    searchSection: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 56,
        paddingBottom: 12,
        backgroundColor: '#111111',
        gap: 10,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A2E',
        borderRadius: 14,
        paddingHorizontal: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: '#262640',
    },
    searchInput: {
        flex: 1,
        color: '#FFFFFF',
        fontSize: 14,
        paddingVertical: 13,
    },
    qrButton: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#1A1A2E',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#262640',
    },

    // ─── Sections
    sectionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 24,
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    sectionCount: {
        fontSize: 13,
        color: '#737373',
    },

    // ─── Featured
    featuredList: {
        paddingLeft: 16,
        paddingRight: 4,
        gap: 12,
    },
    featuredCard: {
        width: FEATURED_WIDTH,
        height: FEATURED_HEIGHT,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#1A1A2E',
    },
    featuredGradient: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 16,
        paddingBottom: 16,
        paddingTop: 40,
    },
    featuredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
        gap: 4,
        marginBottom: 8,
    },
    featuredBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#F59E0B',
    },
    featuredName: {
        fontSize: 18,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    featuredLocation: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    featuredCity: {
        fontSize: 12,
        color: '#A3A3A3',
    },

    // ─── Museum Row
    museumRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 16,
        marginBottom: 10,
        backgroundColor: '#1A1A2E',
        borderRadius: 16,
        padding: 12,
        gap: 12,
    },
    rowThumb: {
        width: 64,
        height: 64,
        borderRadius: 12,
        backgroundColor: '#262640',
    },
    rowInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    rowName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 3,
    },
    rowLocation: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 2,
    },
    rowCity: {
        fontSize: 12,
        color: '#737373',
    },
    rowDesc: {
        fontSize: 11,
        color: '#525252',
        marginTop: 2,
    },

    // ─── Error / Empty
    errorWrap: {
        alignItems: 'center',
        paddingTop: 60,
    },
    errorText: {
        color: '#F87171',
        fontSize: 14,
        marginBottom: 16,
    },
    retryBtn: {
        backgroundColor: '#4F46E5',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
    },
    retryText: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
    emptyWrap: {
        alignItems: 'center',
        paddingTop: 40,
        gap: 12,
    },
    emptyText: {
        color: '#525252',
        fontSize: 14,
        textAlign: 'center',
        paddingHorizontal: 40,
    },
});
