import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Text, TextField, ThemeToggle } from '@/components';
import { Palette, Radius, Spacing } from '@/constants/theme';
import { HOME_ROUTE, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import type { UserRole } from '@/types';

/** Demo accounts shown as quick-fill chips (all share the same password). */
const DEMO_ACCOUNTS: { role: UserRole; label: string; email: string }[] = [
  { role: 'admin', label: 'Admin', email: 'admin@maintex.com' },
  { role: 'caretaker', label: 'Caretaker', email: 'caretaker.green@maintex.com' },
  { role: 'resident', label: 'Resident', email: 'sneha@greenmeadows.com' },
  { role: 'public', label: 'Public User', email: 'amit.public@maintex.com' },
  { role: 'technician', label: 'Technician', email: 'manoj.tech@maintex.com' },
];

const DEMO_PASSWORD = 'maintex123';

export default function LoginScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { login, isAuthenticating } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    const user = await login(email, password);
    if (!user) {
      setError('Invalid credentials. Try a demo account below.');
      return;
    }
    // Route to the dashboard that matches the authenticated user's role.
    router.replace(HOME_ROUTE[user.role] as never);
  };

  const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: isDark ? colors.background : Palette.navy900 }]}>
      <View style={styles.themeToggleWrap}>
        <ThemeToggle />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          {/* ── Branded header ────────────────────────────── */}
          <View style={styles.brand}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/images/maintex_logo_nobg.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text variant="body" style={{ color: Palette.navy300, textAlign: 'center', marginTop: Spacing.sm }}>
              Facility management, simplified.
            </Text>
          </View>

          {/* ── Login form on a rounded card ──────────────── */}
          <View
            style={[
              styles.formCard,
              {
                backgroundColor: isDark ? colors.surface : Palette.navy800,
                borderColor: isDark ? colors.border : Palette.navy700,
              },
            ]}
          >
            <TextField
              label="Email"
              placeholder="you@maintex.com"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
            />
            <TextField
              label="Password"
              placeholder="••••••••"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={handleLogin}
            />

            {error && (
              <Text variant="caption" style={[styles.error, { color: Palette.coral300 }]}>
                {error}
              </Text>
            )}

            <Button
              label="Sign in"
              onPress={handleLogin}
              loading={isAuthenticating}
              fullWidth
            />
          </View>

          {/* ── Demo account chips ────────────────────────── */}
          <View style={styles.demo}>
            <Text variant="caption" style={{ color: Palette.navy400 }}>
              QUICK DEMO LOGIN
            </Text>
            <View style={styles.chips}>
              {DEMO_ACCOUNTS.map((account) => (
                <Pressable
                  key={account.role}
                  onPress={() => fillDemo(account)}
                  style={[styles.chip, { borderColor: Palette.coral300, backgroundColor: isDark ? 'transparent' : Palette.navy700 }]}
                >
                  <Text variant="label" style={{ color: Palette.coral300 }}>
                    {account.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text variant="caption" style={{ color: Palette.navy400 }}>
              Password for every demo account: {DEMO_PASSWORD}
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  themeToggleWrap: {
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  flex: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    gap: Spacing.xxl,
  },
  brand: { alignItems: 'center', gap: Spacing.sm },
  logoContainer: {
    backgroundColor: Palette.white,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logoImage: {
    width: 220,
    height: 100,
    alignSelf: 'center',
  },
  formCard: {
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
  },
  error: { textAlign: 'center' },
  demo: { gap: Spacing.sm, alignItems: 'center' },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
});
