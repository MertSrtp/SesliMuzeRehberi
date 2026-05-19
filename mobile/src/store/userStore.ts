import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Profile, Badge, UserBadge } from '../types';

export interface BadgeWithStatus extends Badge {
    earned: boolean;
    earned_at?: string;
}

// markExhibitAsListened dönüş tipi
export interface ListenResult {
    pointsAwarded: boolean;
    newBadge: BadgeWithStatus | null;
}

interface UserState {
    profile: Profile | null;
    badges: BadgeWithStatus[];
    isLoading: boolean;
    error: string | null;

    // Puan değişim takibi (ceza uyarısı için)
    previousPoints: number | null;
    penaltyDetected: boolean;
    dismissPenalty: () => void;

    fetchUserProfile: () => Promise<void>;
    fetchUserBadges: (userId: string) => Promise<void>;
    syncUserBadges: (userId: string) => Promise<BadgeWithStatus | null>;
    updateProfile: (userId: string, updates: Partial<Profile>) => Promise<void>;
    markExhibitAsListened: (museumId: string, exhibitId: string) => Promise<ListenResult>;
}

export const useUserStore = create<UserState>((set, get) => ({
    profile: null,
    badges: [],
    isLoading: false,
    error: null,
    previousPoints: null,
    penaltyDetected: false,

    dismissPenalty: () => set({ penaltyDetected: false }),

    fetchUserProfile: async () => {
        set({ isLoading: true, error: null });

        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .limit(1)
                .single();

            if (error) throw error;

            const profile = data as Profile;
            const prevProfile = get().profile;

            // ── Ceza Algılama ──────────────────────────
            // Önceki profil varsa ve puan düştüyse → ceza uyarısı göster
            const prev = get().previousPoints;
            if (prev !== null && profile.total_points < prev) {
                set({ penaltyDetected: true });
                console.log(`⚠️ Puan düşüşü algılandı: ${prev} → ${profile.total_points}`);
            }

            set({
                profile,
                previousPoints: profile.total_points,
                isLoading: false,
            });

            // Profil yüklenince rozetleri senkronize et
            await get().syncUserBadges(profile.id);
        } catch (err: any) {
            set({
                error: err.message || 'Profil yüklenirken hata oluştu.',
                isLoading: false,
            });
        }
    },

    fetchUserBadges: async (userId: string) => {
        try {
            // Tüm rozetleri çek
            const { data: allBadges, error: badgeError } = await supabase
                .from('badges')
                .select('*')
                .order('condition_value', { ascending: true });

            if (badgeError) throw badgeError;

            // Kullanıcının kazandığı rozetleri çek
            const { data: earnedBadges, error: userBadgeError } = await supabase
                .from('user_badges')
                .select('*')
                .eq('user_id', userId);

            if (userBadgeError) throw userBadgeError;

            const earnedIds = new Set(
                (earnedBadges as UserBadge[]).map((ub) => ub.badge_id),
            );

            const earnedMap = new Map(
                (earnedBadges as UserBadge[]).map((ub) => [ub.badge_id, ub.earned_at]),
            );

            // Eşleştir: kazanılmış + kilitli
            const badgesWithStatus: BadgeWithStatus[] = (allBadges as Badge[]).map(
                (badge) => ({
                    ...badge,
                    earned: earnedIds.has(badge.id),
                    earned_at: earnedMap.get(badge.id),
                }),
            );

            set({ badges: badgesWithStatus });
        } catch (err: any) {
            console.error('Rozet yükleme hatası:', err.message);
        }
    },

    // ─────────────────────────────────────────────────────
    // Merkezi rozet senkronizasyon fonksiyonu
    // Hem profil yüklendiğinde hem puan artışında çağrılır
    // ─────────────────────────────────────────────────────
    syncUserBadges: async (userId: string): Promise<BadgeWithStatus | null> => {
        try {
            // 1. Tüm rozetleri çek
            const { data: allBadges, error: badgeError } = await supabase
                .from('badges')
                .select('*')
                .order('condition_value', { ascending: true });

            if (badgeError || !allBadges) return null;

            // 2. Kullanıcının mevcut rozetlerini çek
            const { data: userBadges, error: ubError } = await supabase
                .from('user_badges')
                .select('badge_id')
                .eq('user_id', userId);

            if (ubError) return null;

            const earnedBadgeIds = new Set((userBadges || []).map((ub: any) => ub.badge_id));

            // 3. Kullanıcının gerçek istatistiklerini çek
            const stats = await getUserStats(userId);

            // 4. Hak edilmiş ama kazanılmamış rozetleri bul
            const newBadgesToInsert: { user_id: string; badge_id: string; earned_at: string }[] = [];
            let firstNewBadge: BadgeWithStatus | null = null;

            for (const badge of allBadges as Badge[]) {
                if (earnedBadgeIds.has(badge.id)) continue;

                const isMet = checkCondition(badge.condition_type, badge.condition_value, stats);
                if (!isMet) continue;

                const now = new Date().toISOString();
                newBadgesToInsert.push({
                    user_id: userId,
                    badge_id: badge.id,
                    earned_at: now,
                });

                // UI'da ilk yeni rozeti göster
                if (!firstNewBadge) {
                    firstNewBadge = { ...badge, earned: true, earned_at: now };
                }
            }

            // 5. Toplu INSERT
            if (newBadgesToInsert.length > 0) {
                const { error: insertError } = await supabase
                    .from('user_badges')
                    .insert(newBadgesToInsert);

                if (insertError) {
                    // RLS hatası olabilir — tekil insert dene (fallback)
                    console.warn('⚠️ Toplu rozet ekleme başarısız, tekil deneniyor...');
                    let insertedCount = 0;
                    for (const item of newBadgesToInsert) {
                        const { error: singleErr } = await supabase
                            .from('user_badges')
                            .insert(item);
                        if (!singleErr) {
                            insertedCount++;
                        } else {
                            // RLS engeli — sessizce atla (kullanıcıya policy eklenmeli)
                            console.warn(`⚠️ Rozet eklenemedi (RLS?): ${singleErr.message}`);
                        }
                    }
                    if (insertedCount > 0) {
                        console.log(`🏅 ${insertedCount} yeni rozet kazanıldı!`);
                    } else {
                        // Hiçbir rozet eklenemedi — muhtemelen RLS politikası eksik
                        console.warn('⚠️ Rozet ekleme başarısız. Supabase user_badges tablosuna INSERT RLS politikası eklenmeli.');
                        firstNewBadge = null; // UI'da modal gösterme
                    }
                } else {
                    console.log(`🏅 ${newBadgesToInsert.length} yeni rozet kazanıldı!`);
                }
            }

            // 6. Rozet listesini yenile
            await get().fetchUserBadges(userId);

            return firstNewBadge;
        } catch (err: any) {
            console.error('Rozet senkronizasyon hatası:', err.message);
            return null;
        }
    },

    updateProfile: async (userId: string, updates: Partial<Profile>) => {
        const { error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', userId);

        if (error) throw error;

        // Profili yenile
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (data) set({ profile: data as Profile });
    },

    markExhibitAsListened: async (museumId: string, exhibitId: string): Promise<ListenResult> => {
        const profile = get().profile;
        if (!profile) return { pointsAwarded: false, newBadge: null };

        try {
            // Daha önce dinlenmiş mi kontrol et
            const { data: existing } = await supabase
                .from('user_progress')
                .select('id')
                .eq('user_id', profile.id)
                .eq('exhibit_id', exhibitId)
                .maybeSingle();

            // Zaten dinlenmişse tekrar puan verme
            if (existing) return { pointsAwarded: false, newBadge: null };

            // user_progress tablosuna kaydet
            const { error: progressError } = await supabase
                .from('user_progress')
                .insert({
                    user_id: profile.id,
                    museum_id: museumId,
                    exhibit_id: exhibitId,
                    listened: true,
                    listened_at: new Date().toISOString(),
                    points_earned: 10,
                });

            if (progressError) {
                console.error('Progress kayıt hatası:', progressError.message);
                return { pointsAwarded: false, newBadge: null };
            }

            // Puanı artır
            const newPoints = (profile.total_points || 0) + 10;
            const { error: pointsError } = await supabase
                .from('profiles')
                .update({ total_points: newPoints })
                .eq('id', profile.id);

            if (!pointsError) {
                set({
                    profile: { ...profile, total_points: newPoints },
                    previousPoints: newPoints,
                });
            }

            console.log(`✅ Eser dinlendi: ${exhibitId} (+10 puan, toplam: ${newPoints})`);

            // ── Merkezi Rozet Senkronizasyonu ────────────
            const newBadge = await get().syncUserBadges(profile.id);

            return { pointsAwarded: true, newBadge };
        } catch (err: any) {
            console.error('Dinleme kaydı hatası:', err.message);
            return { pointsAwarded: false, newBadge: null };
        }
    },
}));

// ─── Kullanıcı İstatistikleri ───────────────────────────
interface UserStats {
    exhibitCount: number;
    museumCount: number;
    streakDays: number;
}

async function getUserStats(userId: string): Promise<UserStats> {
    try {
        const { data: progressData, error } = await supabase
            .from('user_progress')
            .select('exhibit_id, museum_id, listened_at')
            .eq('user_id', userId)
            .eq('listened', true);

        if (error || !progressData) {
            return { exhibitCount: 0, museumCount: 0, streakDays: 0 };
        }

        const uniqueExhibits = new Set(progressData.map((p: any) => p.exhibit_id));
        const exhibitCount = uniqueExhibits.size;

        const uniqueMuseums = new Set(progressData.map((p: any) => p.museum_id));
        const museumCount = uniqueMuseums.size;

        const streakDays = calculateStreak(progressData.map((p: any) => p.listened_at));

        return { exhibitCount, museumCount, streakDays };
    } catch (err: any) {
        console.error('İstatistik çekme hatası:', err.message);
        return { exhibitCount: 0, museumCount: 0, streakDays: 0 };
    }
}

// ─── Streak Hesaplama ───────────────────────────────────
function calculateStreak(dates: string[]): number {
    if (dates.length === 0) return 0;

    const uniqueDays = [...new Set(
        dates.map((d) => {
            const date = new Date(d);
            return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
        }),
    )].sort().reverse();

    if (uniqueDays.length === 0) return 0;

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;

    const lastActiveDay = uniqueDays[0];
    if (lastActiveDay !== todayStr) {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${yesterday.getMonth()}-${yesterday.getDate()}`;
        if (lastActiveDay !== yesterdayStr) return 0;
    }

    let streak = 1;
    for (let i = 0; i < uniqueDays.length - 1; i++) {
        const [y1, m1, d1] = uniqueDays[i].split('-').map(Number);
        const [y2, m2, d2] = uniqueDays[i + 1].split('-').map(Number);

        const date1 = new Date(y1, m1, d1);
        const date2 = new Date(y2, m2, d2);

        const diffMs = date1.getTime() - date2.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (Math.round(diffDays) === 1) {
            streak++;
        } else {
            break;
        }
    }

    return streak;
}

// ─── Koşul Kontrolü ─────────────────────────────────────
function checkCondition(
    conditionType: string,
    conditionValue: number,
    stats: UserStats,
): boolean {
    switch (conditionType) {
        case 'exhibit_count':
            return stats.exhibitCount >= conditionValue;
        case 'museum_count':
            return stats.museumCount >= conditionValue;
        case 'streak':
            return stats.streakDays >= conditionValue;
        default:
            return false;
    }
}
