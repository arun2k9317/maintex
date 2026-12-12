import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './Text';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: number;
  readonly?: boolean;
  label?: string;
  compact?: boolean;
}

const STAR_COUNT = 5;

export function StarRating({
  value,
  onChange,
  size = 32,
  readonly = false,
  label,
  compact = false,
}: StarRatingProps) {
  const { colors } = useTheme();

  const handlePress = (star: number) => {
    if (readonly || !onChange) return;
    onChange(star === value ? 0 : star);
  };

  const stars = Array.from({ length: STAR_COUNT }, (_, i) => i + 1);

  return (
    <View style={compact ? styles.compactContainer : styles.container}>
      {label && !compact && (
        <Text variant="label" color="textSecondary" style={styles.label}>
          {label}
        </Text>
      )}
      <View style={[styles.starRow, compact && styles.compactStarRow]}>
        {stars.map((star) => {
          const filled = star <= value;
          return (
            <Pressable
              key={star}
              onPress={() => handlePress(star)}
              disabled={readonly}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              style={({ pressed }) => [
                !readonly && styles.touchable,
                pressed && !readonly && { transform: [{ scale: 1.2 }] },
              ]}
            >
              <Ionicons
                name={filled ? 'star' : 'star-outline'}
                size={compact ? 14 : size}
                color={filled ? colors.statusWarning : colors.placeholder}
              />
            </Pressable>
          );
        })}
        {compact && value > 0 && (
          <Text variant="caption" color="textSecondary" style={styles.compactLabel}>
            {value}/5
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    marginBottom: 2,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  compactStarRow: {
    gap: 2,
  },
  touchable: {
    padding: 2,
  },
  compactLabel: {
    marginLeft: 4,
    fontSize: 12,
  },
});