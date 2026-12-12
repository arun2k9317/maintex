import { Colors, type ThemeName } from './colors';

export function getThemeColors(scheme: ThemeName) {
  return Colors[scheme];
}

/** React Navigation theme colours derived from Royal Plum tokens. */
export function navigationTheme(scheme: ThemeName) {
  const c = Colors[scheme];
  return {
    dark: scheme === 'dark',
    colors: {
      primary: c.primary,
      background: c.background,
      card: c.surface,
      text: c.text,
      border: c.border,
      notification: c.statusDanger,
    },
  };
}