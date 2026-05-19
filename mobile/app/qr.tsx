import { useState, useEffect } from 'react';
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    Dimensions,
    Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ArrowLeft, ScanLine, Zap } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
    FadeIn,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SCAN_SIZE = SCREEN_WIDTH * 0.7;

export default function QRScannerScreen() {
    const router = useRouter();
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);

    // Tarama çizgisi animasyonu
    const lineY = useSharedValue(0);

    useEffect(() => {
        lineY.value = withRepeat(
            withTiming(SCAN_SIZE - 4, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
            -1,
            true,
        );
    }, []);

    const lineStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: lineY.value }],
    }));

    const handleBarCodeScanned = async ({ data }: { data: string }) => {
        if (scanned) return;
        setScanned(true);

        // Titreşim
        try {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch { }

        // Yönlendirme mantığı
        // QR formatları: museum:{id} veya exhibit:{id} veya direkt URL
        if (data.startsWith('museum:')) {
            const museumId = data.replace('museum:', '');
            router.replace(`/museum/${museumId}` as any);
        } else if (data.startsWith('exhibit:')) {
            const exhibitId = data.replace('exhibit:', '');
            router.replace(`/exhibit/${exhibitId}` as any);
        } else {
            // Genel URL veya bilinmeyen format
            router.back();
        }
    };

    // İzin kontrolü
    if (!permission) {
        return (
            <View style={styles.container}>
                <Text style={styles.permissionText}>Kamera izni kontrol ediliyor...</Text>
            </View>
        );
    }

    if (!permission.granted) {
        return (
            <View style={styles.container}>
                <Animated.View entering={FadeIn.duration(500)} style={styles.permissionWrap}>
                    <View style={styles.permissionIcon}>
                        <ScanLine size={48} color="#818CF8" strokeWidth={1.5} />
                    </View>
                    <Text style={styles.permissionTitle}>Kamera İzni Gerekli</Text>
                    <Text style={styles.permissionDesc}>
                        QR kod okuyabilmek için kamera erişimine ihtiyacımız var.
                    </Text>
                    <Pressable style={styles.permissionBtn} onPress={requestPermission}>
                        <Text style={styles.permissionBtnText}>İzin Ver</Text>
                    </Pressable>
                </Animated.View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView
                style={StyleSheet.absoluteFillObject}
                barcodeScannerSettings={{
                    barcodeTypes: ['qr'],
                }}
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            />

            {/* Overlay */}
            <View style={styles.overlay}>
                {/* Üst karanlık */}
                <View style={styles.darkArea} />

                {/* Orta: tarama çerçevesi */}
                <View style={styles.middleRow}>
                    <View style={styles.darkArea} />
                    <View style={styles.scanFrame}>
                        {/* Köşe çizgileri */}
                        <View style={[styles.corner, styles.cornerTL]} />
                        <View style={[styles.corner, styles.cornerTR]} />
                        <View style={[styles.corner, styles.cornerBL]} />
                        <View style={[styles.corner, styles.cornerBR]} />
                        {/* Tarama çizgisi */}
                        <Animated.View style={[styles.scanLine, lineStyle]} />
                    </View>
                    <View style={styles.darkArea} />
                </View>

                {/* Alt karanlık + metin */}
                <View style={[styles.darkArea, styles.bottomArea]}>
                    <Zap size={16} color="#818CF8" strokeWidth={2} />
                    <Text style={styles.hintText}>
                        Müze veya eserin QR kodunu taratın
                    </Text>
                    {scanned && (
                        <Pressable
                            style={styles.rescanBtn}
                            onPress={() => setScanned(false)}
                        >
                            <Text style={styles.rescanText}>Tekrar Tara</Text>
                        </Pressable>
                    )}
                </View>
            </View>

            {/* Geri butonu */}
            <Pressable style={styles.backButton} onPress={() => router.back()}>
                <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },

    // Overlay
    overlay: {
        ...StyleSheet.absoluteFillObject,
    },
    darkArea: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
    },
    middleRow: {
        flexDirection: 'row',
        height: SCAN_SIZE,
    },
    scanFrame: {
        width: SCAN_SIZE,
        height: SCAN_SIZE,
        position: 'relative',
    },

    // Köşeler
    corner: {
        position: 'absolute',
        width: 28,
        height: 28,
        borderColor: '#818CF8',
    },
    cornerTL: {
        top: 0,
        left: 0,
        borderTopWidth: 3,
        borderLeftWidth: 3,
        borderTopLeftRadius: 8,
    },
    cornerTR: {
        top: 0,
        right: 0,
        borderTopWidth: 3,
        borderRightWidth: 3,
        borderTopRightRadius: 8,
    },
    cornerBL: {
        bottom: 0,
        left: 0,
        borderBottomWidth: 3,
        borderLeftWidth: 3,
        borderBottomLeftRadius: 8,
    },
    cornerBR: {
        bottom: 0,
        right: 0,
        borderBottomWidth: 3,
        borderRightWidth: 3,
        borderBottomRightRadius: 8,
    },

    // Tarama çizgisi
    scanLine: {
        position: 'absolute',
        left: 8,
        right: 8,
        height: 2,
        backgroundColor: '#818CF8',
        shadowColor: '#818CF8',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 8,
    },

    // Alt alan
    bottomArea: {
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingTop: 32,
        gap: 8,
    },
    hintText: {
        color: '#A3A3A3',
        fontSize: 14,
        fontWeight: '500',
    },
    rescanBtn: {
        marginTop: 12,
        backgroundColor: '#4F46E5',
        paddingHorizontal: 24,
        paddingVertical: 10,
        borderRadius: 12,
    },
    rescanText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 13,
    },

    // Geri
    backButton: {
        position: 'absolute',
        top: 52,
        left: 16,
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // İzin ekranı
    permissionWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    permissionIcon: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: 'rgba(129,140,248,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    permissionTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    permissionDesc: {
        fontSize: 14,
        color: '#737373',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 28,
    },
    permissionText: {
        color: '#737373',
        fontSize: 14,
        textAlign: 'center',
        marginTop: 100,
    },
    permissionBtn: {
        backgroundColor: '#4F46E5',
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 14,
    },
    permissionBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },
});
