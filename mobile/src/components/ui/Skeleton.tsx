import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
} from 'react-native-reanimated';

interface SkeletonProps {
    width?: number | string;
    height?: number;
    borderRadius?: number;
}

export default function Skeleton({
    width = '100%',
    height = 20,
    borderRadius = 12,
}: SkeletonProps) {
    const opacity = useSharedValue(0.3);

    useEffect(() => {
        opacity.value = withRepeat(
            withTiming(0.7, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
            -1,
            true,
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    return (
        <Animated.View
            style={[
                {
                    width: width as any,
                    height,
                    borderRadius,
                    backgroundColor: '#2A2A3E',
                },
                animatedStyle,
            ]}
        />
    );
}

// Müze kartı için önceden hazır iskelet bileşeni
export function MuseumCardSkeleton() {
    return (
        <View style={skeletonStyles.card}>
            <Skeleton height={200} borderRadius={0} />
            <View style={skeletonStyles.textArea}>
                <Skeleton width="70%" height={22} />
                <View style={{ height: 8 }} />
                <Skeleton width="40%" height={16} />
            </View>
        </View>
    );
}

const skeletonStyles = StyleSheet.create({
    card: {
        marginBottom: 20,
        borderRadius: 24,
        backgroundColor: '#1A1A2E',
        overflow: 'hidden',
    },
    textArea: {
        padding: 16,
    },
});
