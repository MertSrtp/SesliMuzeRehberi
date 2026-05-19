import { Tabs, useRouter } from 'expo-router';
import { View, Pressable, StyleSheet } from 'react-native';
import { Home, User, ScanLine } from 'lucide-react-native';

export default function TabLayout() {
    const router = useRouter();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: '#818CF8',
                tabBarInactiveTintColor: '#6B7280',
                tabBarStyle: {
                    backgroundColor: '#0D0D14',
                    borderTopColor: '#1A1A2E',
                    borderTopWidth: 1,
                    height: 72,
                    paddingBottom: 12,
                    paddingTop: 8,
                    elevation: 0,
                    shadowOpacity: 0,
                },
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                    letterSpacing: 0.3,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Ana Sayfa',
                    tabBarIcon: ({ color, focused }) => (
                        <View
                            style={[
                                styles.iconWrap,
                                focused && styles.iconWrapActive,
                            ]}
                        >
                            <Home
                                size={22}
                                color={color}
                                strokeWidth={focused ? 2.5 : 1.8}
                            />
                        </View>
                    ),
                }}
            />
            <Tabs.Screen
                name="qr-tab"
                options={{
                    title: 'QR Tara',
                    tabBarIcon: ({ focused }) => (
                        <View style={styles.qrBtnOuter}>
                            <View style={styles.qrBtnInner}>
                                <ScanLine
                                    size={24}
                                    color="#FFFFFF"
                                    strokeWidth={2}
                                />
                            </View>
                        </View>
                    ),
                    tabBarLabel: () => null,
                }}
                listeners={{
                    tabPress: (e) => {
                        e.preventDefault();
                        router.push('/qr' as any);
                    },
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profil',
                    tabBarIcon: ({ color, focused }) => (
                        <View
                            style={[
                                styles.iconWrap,
                                focused && styles.iconWrapActive,
                            ]}
                        >
                            <User
                                size={22}
                                color={color}
                                strokeWidth={focused ? 2.5 : 1.8}
                            />
                        </View>
                    ),
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    iconWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    iconWrapActive: {
        backgroundColor: 'rgba(49, 46, 129, 0.4)',
    },
    qrBtnOuter: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: -28,
    },
    qrBtnInner: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
    },
});
