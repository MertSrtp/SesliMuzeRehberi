import '../global.css';

import { useEffect } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../src/store/authStore';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const { session, isLoading, initialize } = useAuthStore();

  // Auth listener başlat
  useEffect(() => {
    initialize();
  }, []);

  // Oturum durumuna göre yönlendirme
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      // Oturum yok → Login'e yönlendir
      router.replace('/(auth)/login' as any);
    } else if (session && inAuthGroup) {
      // Oturum var ama hâlâ auth sayfasında → Ana sayfaya yönlendir
      router.replace('/(tabs)' as any);
    }
  }, [session, isLoading, segments]);

  // Yükleniyor ekranı
  if (isLoading) {
    return (
      <View style={styles.loading}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#111111' },
          animation: 'slide_from_right',
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#0D0D14',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
