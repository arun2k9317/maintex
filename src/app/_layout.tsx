import type { Theme } from '@react-navigation/native';
import { ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, HOME_ROUTE, useAuth } from '@/context/AuthContext';
import { AppThemeProvider } from '@/context/ThemeContext';
import { Palette } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Custom React Navigation themes built from our palette. */
const NavThemeLight: Theme = {
  dark: false,
  colors: {
    primary: Palette.navy900,
    background: Palette.navy50,
    card: Palette.white,
    text: Palette.navy900,
    border: Palette.navy200,
    notification: Palette.coral300,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '700' },
    heavy: { fontFamily: 'System', fontWeight: '800' },
  },
};

const NavThemeDark: Theme = {
  dark: true,
  colors: {
    primary: Palette.sand300,
    background: Palette.navy950,
    card: Palette.navy900,
    text: Palette.navy50,
    border: Palette.navy800,
    notification: Palette.coral300,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '700' },
    heavy: { fontFamily: 'System', fontWeight: '800' },
  },
};

/**
 * Keeps navigation in sync with auth state: signed-out users are bounced to the
 * login screen, and a signed-in user sitting on the login screen is forwarded
 * to their role dashboard.
 */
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
  const { isDark } = useTheme();
  useProtectedRoute();

  return (
    <ThemeProvider value={isDark ? NavThemeDark : NavThemeLight}>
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

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
