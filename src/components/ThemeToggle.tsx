import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { ThemePreference } from '@/context/ThemeContext';

import { Text } from './Text';

const ICON: Record<ThemePreference, keyof typeof Ionicons.glyphMap> = {
  system: 'phone-portrait-outline',
  light: 'sunny',
  dark: 'moon',
};

const LABEL: Record<ThemePreference, string> = {
  system: 'Auto',
  light: 'Light',
  dark: 'Dark',
};

/**
 * Compact theme toggle button that cycles system → light → dark.
 * Displays a sun/moon/phone icon with a label.
 */
export function ThemeToggle() {
  const { preference, cycleTheme, colors } = useAppTheme();

  return (
    <Pressable
      onPress={cycleTheme}
      style={({ pressed }) => [
        styles.toggle,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
      accessibilityLabel={`Theme: ${LABEL[preference]}. Tap to change.`}
      accessibilityRole="button"
    >
      <Ionicons
        name={ICON[preference]}
        size={14}
        color={preference === 'dark' ? colors.accent : preference === 'light' ? colors.statusWarning : colors.textSecondary}
      />
      <Text variant="caption" color="textSecondary">
        {LABEL[preference]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs + 1,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});
