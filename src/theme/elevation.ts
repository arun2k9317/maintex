import { Platform, type ViewStyle } from 'react-native';

import type { ThemeName } from './colors';

/** Subtle card elevation — light mode only; dark uses borders/tonal surfaces. */
export function cardElevation(scheme: ThemeName): ViewStyle {
  if (scheme === 'dark') {
    return {};
  }
  return Platform.select({
    ios: {
      shadowColor: '#302744',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: { elevation: 2 },
    default: {},
  }) as ViewStyle;
}