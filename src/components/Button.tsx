import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'outlined' | 'highlighted' | 'ghost';
type Size = 'sm' | 'md';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  fullWidth,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const containerByVariant: Record<Variant, ViewStyle> = {
    primary: {
      backgroundColor: isDisabled ? colors.disabled : colors.primary,
      borderColor: isDisabled ? colors.disabled : colors.primary,
    },
    secondary: {
      backgroundColor: isDisabled ? colors.disabled : colors.surfaceSecondary,
      borderColor: isDisabled ? colors.disabled : colors.border,
    },
    outlined: {
      backgroundColor: 'transparent',
      borderColor: isDisabled ? colors.disabled : colors.primary,
    },
    highlighted: {
      backgroundColor: isDisabled ? colors.disabled : colors.accent,
      borderColor: isDisabled ? colors.disabled : colors.accent,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
  };

  let textColor: ThemeColor = 'text';
  if (isDisabled) {
    textColor = 'disabledForeground';
  } else if (variant === 'primary') {
    textColor = 'onPrimary';
  } else if (variant === 'highlighted') {
    textColor = 'accentText';
  } else if (variant === 'outlined') {
    textColor = 'primary';
  } else if (variant === 'ghost') {
    textColor = 'textSecondary';
  }

  const spinnerColor =
    variant === 'primary' ? colors.onPrimary : variant === 'highlighted' ? colors.accentText : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        containerByVariant[variant],
        fullWidth && styles.fullWidth,
        pressed &&
          !isDisabled &&
          variant === 'primary' && { backgroundColor: colors.primaryPressed, borderColor: colors.primaryPressed },
        pressed && !isDisabled && variant !== 'primary' && { opacity: 0.88 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <Text variant="label" color={textColor} style={styles.buttonLabel}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  sm: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, minHeight: 40 },
  md: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg },
  fullWidth: { alignSelf: 'stretch' },
  buttonLabel: { fontSize: FontSize.body, fontWeight: '600' },
});