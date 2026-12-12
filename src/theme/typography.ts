import { Platform } from 'react-native';

export const FontSize = {
  metadata: 11,
  caption: 12,
  label: 13,
  bodySecondary: 14,
  body: 15,
  cardHeading: 16,
  subsection: 18,
  section: 20,
  screen: 24,
  display: 30,
} as const;

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const LineHeight = {
  display: 36,
  screen: 30,
  section: 26,
  subsection: 24,
  cardHeading: 22,
  body: 22,
  bodySecondary: 20,
  label: 18,
  caption: 16,
  metadata: 14,
};

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    malayalam: 'NotoSansMalayalam-Regular',
    mono: 'Menlo',
  },
  android: {
    sans: 'Roboto',
    malayalam: 'NotoSansMalayalam-Regular',
    mono: 'monospace',
  },
  default: {
    sans: 'System',
    malayalam: 'NotoSansMalayalam-Regular',
    mono: 'monospace',
  },
  web: {
    sans: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    malayalam: '"Noto Sans Malayalam", sans-serif',
    mono: 'ui-monospace, monospace',
  },
});