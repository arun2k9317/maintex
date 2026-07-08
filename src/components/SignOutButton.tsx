import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

import { Button } from './Button';
import { ThemeToggle } from './ThemeToggle';

/** Header action that clears auth state (the route guard handles redirect). */
export function SignOutButton() {
  const { logout } = useAuth();
  return (
    <View style={styles.row}>
      <ThemeToggle />
      <Button label="Sign out" variant="ghost" size="sm" onPress={logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
});
