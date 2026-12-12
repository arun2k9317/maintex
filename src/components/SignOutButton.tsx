import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

import { ThemeToggle } from './ThemeToggle';

export interface SignOutButtonProps {
  /** Icon-only theme + sign-out for dashboard header. */
  compact?: boolean;
}

/** Header actions: theme cycle and sign out (route guard handles redirect). */
export function SignOutButton({ compact = true }: SignOutButtonProps) {
  const { logout } = useAuth();
  const { colors } = useTheme();

  if (!compact) {
    return (
      <View style={styles.row}>
        <ThemeToggle />
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <ThemeToggle compact />
      <Pressable
        onPress={logout}
        accessibilityLabel="Sign out"
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.iconBtn,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flexShrink: 0,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});