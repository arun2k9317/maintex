import { useAppTheme } from '@/context/ThemeContext';

/**
 * Returns the active palette plus the resolved theme name.
 * Delegates to AppThemeProvider which handles user preference + system scheme.
 */
export function useTheme() {
  const { colors, scheme, isDark } = useAppTheme();
  return { colors, scheme, isDark };
}
