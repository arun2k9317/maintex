import type { Theme } from '@react-navigation/native';
import { ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, type ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SystemChrome } from '@/components/SystemChrome';
import { AuthProvider, HOME_ROUTE, useAuth } from '@/context/AuthContext';
import { AppThemeProvider } from '@/context/ThemeContext';
import { Fonts, navigationTheme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const navFonts: Theme['fonts'] = {
  regular: { fontFamily: Fonts?.sans ?? 'System', fontWeight: '400' },
  medium: { fontFamily: Fonts?.sans ?? 'System', fontWeight: '500' },
  bold: { fontFamily: Fonts?.sans ?? 'System', fontWeight: '700' },
  heavy: { fontFamily: Fonts?.sans ?? 'System', fontWeight: '800' },
};

function useProtectedRoute() {
  const { user } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const seg = segments as string[];
    const onLogin = seg.length === 0 || seg[0] === 'index';

    if (!user && !onLogin) {
      router.replace('/');
    } else if (user && onLogin) {
      router.replace(HOME_ROUTE[user.role] as never);
    }
  }, [user, segments, router]);
}

function RootNavigator() {
  const { isDark, scheme } = useTheme();
  useProtectedRoute();

  const navTheme = useMemo(() => {
    const base = navigationTheme(scheme);
    return { ...base, fonts: navFonts } as Theme;
  }, [scheme]);

  return (
    <ThemeProvider value={navTheme}>
      <SystemChrome />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(caretaker)" />
        <Stack.Screen name="(resident)" />
        <Stack.Screen name="(technician)" />
        <Stack.Screen name="request/[id]" options={{ presentation: 'card' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

function ThemedAppShell({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <ThemedAppShell>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemedAppShell>
    </AppThemeProvider>
  );
}