import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Colors } from '@/constants/theme';
import type { ThemeName } from '@/constants/theme';

/* ── Types ───────────────────────────────────────────────── */

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  /** The resolved palette (light or dark). */
  colors: typeof Colors.light | typeof Colors.dark;
  /** The resolved scheme name. */
  scheme: ThemeName;
  /** Convenience boolean. */
  isDark: boolean;
  /** The user's stored preference. */
  preference: ThemePreference;
  /** Cycle through: system → light → dark → system. */
  cycleTheme: () => void;
  /** Set an explicit preference. */
  setPreference: (p: ThemePreference) => void;
}

const STORAGE_KEY = '@maintex_theme';

const ThemeContext = createContext<ThemeContextValue | null>(null);

/* ── Provider ────────────────────────────────────────────── */

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceRaw] = useState<ThemePreference>('system');
  const [loaded, setLoaded] = useState(false);

  // Hydrate stored preference on mount.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (value === 'light' || value === 'dark' || value === 'system') {
          setPreferenceRaw(value);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceRaw(p);
    AsyncStorage.setItem(STORAGE_KEY, p).catch(() => {});
  }, []);

  const cycleTheme = useCallback(() => {
    setPreference(
      preference === 'system' ? 'light' : preference === 'light' ? 'dark' : 'system',
    );
  }, [preference, setPreference]);

  // Resolve the effective scheme.
  const resolved: ThemeName =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  const value: ThemeContextValue = {
    colors: Colors[resolved],
    scheme: resolved,
    isDark: resolved === 'dark',
    preference,
    cycleTheme,
    setPreference,
  };

  // Don't render children until we've read the stored pref to avoid a flash.
  if (!loaded) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/* ── Hook ────────────────────────────────────────────────── */

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within an AppThemeProvider');
  }
  return ctx;
}
