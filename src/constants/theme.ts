/**
 * Maintex design tokens.
 *
 * Palette inspired by a deep-navy / warm-accent colour scheme:
 *   #312C51 — deep navy-purple (darkest)
 *   #48426D — medium purple
 *   #F0C38E — warm sand / peach
 *   #F1AA9B — coral / salmon pink
 *
 * A full ramp is derived from these anchors so every semantic token maps
 * cleanly in both light and dark modes.
 */

import { Platform } from 'react-native';

import type { RequestStatus, RequestPriority } from '@/types';

export const Palette = {
  /* ── Deep navy / purple ramp ─────────────────────────────── */
  navy950: '#1E1A36',   // extra-deep tint (true dark bg)
  navy900: '#312C51',   // hero dark
  navy800: '#3D3762',   // slightly lighter
  navy700: '#48426D',   // hero medium
  navy600: '#5B5587',   // muted mid-tone
  navy500: '#7872A0',   // softer mid
  navy400: '#9B96BA',   // gentle lavender
  navy300: '#BEB9D5',   // light lavender
  navy200: '#DDDAEB',   // very light lavender
  navy100: '#EEEDF5',   // near-white lavender
  navy50:  '#F7F6FB',   // whisper lavender

  /* ── Warm accent ramp ────────────────────────────────────── */
  sand500: '#D4A35C',   // deeper gold
  sand400: '#E2B474',   // warm gold
  sand300: '#F0C38E',   // hero sand / peach
  sand200: '#F5D8B3',   // lighter sand
  sand100: '#FBF0E2',   // near-white sand

  /* ── Coral accent ramp ───────────────────────────────────── */
  coral500: '#E0826E',  // deeper coral
  coral400: '#E99684',  // medium coral
  coral300: '#F1AA9B',  // hero coral / pink
  coral200: '#F6C7BD',  // lighter coral
  coral100: '#FBEBE7',  // near-white coral

  /* ── Neutrals (kept for text / white space) ──────────────── */
  white:   '#FFFFFF',
  black:   '#0A0A0A',
} as const;

export const Colors = {
  light: {
    text: Palette.navy900,
    textSecondary: Palette.navy600,
    textInverse: Palette.white,
    background: Palette.navy50,
    backgroundMuted: Palette.white,
    surface: Palette.white,
    surfaceElevated: Palette.navy100,
    border: Palette.navy200,
    borderStrong: Palette.navy300,

    /* ── Primary accent (sand / peach) ──────────────────────── */
    accent: Palette.sand300,
    accentMuted: Palette.sand100,
    accentText: Palette.navy900,

    /* ── Secondary accent (coral / pink) ────────────────────── */
    accentSecondary: Palette.coral300,
    accentSecondaryMuted: Palette.coral100,
    accentSecondaryText: Palette.navy900,

    /* ── Status colours (colorful, not monochrome) ──────────── */
    statusSuccess: '#34C759',
    statusWarning: Palette.sand500,
    statusDanger: Palette.coral500,

    /* ── Tab bar ────────────────────────────────────────────── */
    tabBar: Palette.white,
    tabBarBorder: Palette.navy200,
    tabActive: Palette.navy900,
    tabInactive: Palette.navy400,

    tint: Palette.navy900,
  },
  dark: {
    text: Palette.navy50,
    textSecondary: Palette.navy300,
    textInverse: Palette.navy950,
    background: Palette.navy950,
    backgroundMuted: Palette.navy900,
    surface: Palette.navy800,
    surfaceElevated: Palette.navy700,
    border: Palette.navy700,
    borderStrong: Palette.navy600,

    /* ── Primary accent (sand / peach) ──────────────────────── */
    accent: Palette.sand300,
    accentMuted: '#3D3250',
    accentText: Palette.navy950,

    /* ── Secondary accent (coral / pink) ────────────────────── */
    accentSecondary: Palette.coral300,
    accentSecondaryMuted: '#3D2A36',
    accentSecondaryText: Palette.navy950,

    /* ── Status colours ─────────────────────────────────────── */
    statusSuccess: '#30D158',
    statusWarning: Palette.sand400,
    statusDanger: Palette.coral400,

    /* ── Tab bar ────────────────────────────────────────────── */
    tabBar: Palette.navy900,
    tabBarBorder: Palette.navy800,
    tabActive: Palette.sand300,
    tabInactive: Palette.navy500,

    tint: Palette.sand300,
  },
} as const;

export type ThemeName = keyof typeof Colors;
export type ThemeColor = keyof typeof Colors.light;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const FontSize = {
  xs: 12,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 22,
  xxl: 28,
  xxxl: 34,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    rounded: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
});

/** Human readable labels for each request status. */
export const StatusLabels: Record<RequestStatus, string> = {
  pending: 'Pending',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const PriorityLabels: Record<RequestPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
