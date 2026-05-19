import { View, Pressable, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring
} from 'react-native-reanimated';

interface StarRatingProps {
    rating: number;
    onRate: (rating: number) => void;
    size?: number;
    color?: string;
}

export default function StarRating({
    rating,
    onRate,
    size = 32,
    color = '#F59E0B',
}: StarRatingProps) {
    return (
        <View style={styles.container}>
            {[1, 2, 3, 4, 5].map((star) => (
                <StarItem
                    key={star}
                    index={star}
                    filled={star <= rating}
                    size={size}
                    color={color}
                    onPress={() => onRate(star)}
                />
            ))}
        </View>
    );
}

function StarItem({
    index,
    filled,
    size,
    color,
    onPress,
}: {
    index: number;
    filled: boolean;
    size: number;
    color: string;
    onPress: () => void;
}) {
    const scale = useSharedValue(1);

    const animStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePress = () => {
        scale.value = withSpring(1.3, { damping: 8 }, () => {
            scale.value = withSpring(1);
        });
        onPress();
    };

    return (
        <Pressable onPress={handlePress} hitSlop={4}>
            <Animated.View style={animStyle}>
                <Star
                    size={size}
                    color={color}
                    strokeWidth={1.5}
                    fill={filled ? color : 'transparent'}
                />
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
});
