import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

// SSR ortamında (Expo Router web pre-render) AsyncStorage çalışmaz.
// Bu yüzden storage'ı platform kontrolü ile belirliyoruz.
const isServer = typeof window === 'undefined';

const customStorage = {
    getItem: async (key: string) => {
        if (isServer) return null;
        return AsyncStorage.getItem(key);
    },
    setItem: async (key: string, value: string) => {
        if (isServer) return;
        await AsyncStorage.setItem(key, value);
    },
    removeItem: async (key: string) => {
        if (isServer) return;
        await AsyncStorage.removeItem(key);
    },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: customStorage,
        autoRefreshToken: !isServer,
        persistSession: !isServer,
        detectSessionInUrl: false,
    },
});
