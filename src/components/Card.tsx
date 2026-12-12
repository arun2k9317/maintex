import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { cardElevation, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  /** Deep plum featured card (light) / elevated plum (dark) */
  featured?: boolean;
}

/** Bordered surface used as the building block for list rows and panels. */
export function Card({ children, onPress, style, featured }: CardProps) {
  const { colors, scheme } = useTheme();
  const base: ViewStyle = {
    backgroundColor: featured ? (scheme === 'dark' ? colors.surfaceElevated : colors.primary) : colors.surface,
    borderColor: featured ? (scheme === 'dark' ? colors.border : colors.primary) : colors.border,
  };
  const elevation = scheme === 'light' && !featured ? cardElevation(scheme) : undefined;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          base,
          elevation,
          pressed && { backgroundColor: featured ? colors.primaryPressed : colors.surfaceSecondary },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.card, base, elevation, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
});