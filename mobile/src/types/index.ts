// ==========================================
// Sesli Müze Rehberi - TypeScript Tipleri
// Supabase veritabanı şemasına uygun
// ==========================================

export type UserRole = 'visitor' | 'museum_admin' | 'super_admin';
export type CommentStatus = 'pending' | 'approved' | 'rejected';

// ---- Profiles ----
export interface Profile {
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
    total_points: number;
    created_at?: string;
    updated_at?: string;
}

// ---- Museums ----
export interface Museum {
    id: string;
    admin_id: string;
    name: string;
    slug: string;
    description: string;
    city: string;
    cover_image_url: string | null;
    latitude: number;
    longitude: number;
    created_at?: string;
    updated_at?: string;
}

// ---- Exhibits ----
export interface Exhibit {
    id: string;
    museum_id: string;
    title: string;
    description: string;
    long_text: string | null;
    image_url: string | null;
    order_index: number;
    created_at?: string;
    updated_at?: string;
}

// ---- Audio Files ----
export interface AudioFile {
    id: string;
    exhibit_id: string;
    language: string;
    title: string;
    artwork_url: string | null;
    audio_url: string;
    duration_seconds: number;
    created_at?: string;
}

// ---- Exhibit Texts (RAG için embedding destekli) ----
export interface ExhibitText {
    id: string;
    exhibit_id: string;
    language: string;
    long_text: string;
    embedding?: number[]; // pgvector
    created_at?: string;
}

// ---- Comments ----
export interface Comment {
    id: string;
    user_id: string;
    museum_id: string;
    rating: number;
    content: string;
    status: CommentStatus;
    created_at?: string;
    updated_at?: string;
}

// ---- Badges ----
export type BadgeConditionType = 'exhibit_count' | 'museum_count' | 'streak';

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    condition_type: BadgeConditionType;
    condition_value: number;
    created_at?: string;
}

// ---- User Badges ----
export interface UserBadge {
    id: string;
    user_id: string;
    badge_id: string;
    earned_at: string;
}

// ---- User Progress ----
export interface UserProgress {
    id: string;
    user_id: string;
    museum_id: string;
    exhibit_id: string;
    listened: boolean;
    listened_at: string;
    points_earned: number;
    created_at?: string;
}
