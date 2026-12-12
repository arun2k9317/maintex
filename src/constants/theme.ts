/**
 * Royal Plum design system — re-export hub for backward-compatible imports.
 * Canonical definitions live in `src/theme/`.
 */

import type { RequestPriority, RequestStatus } from '@/types';

export {
  Colors,
  lightColors,
  darkColors,
  Spacing,
  screenPaddingHorizontal,
  Radius,
  FontSize,
  FontWeight,
  LineHeight,
  Fonts,
  cardElevation,
  getThemeColors,
  navigationTheme,
  type ThemeColorToken,
  type ThemeColors,
  type ThemeName,
} from '@/theme';

export type ThemeColor = import('@/theme').ThemeColorToken;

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

/** Legacy palette aliases — prefer semantic `Colors` tokens in new code. */
export const Palette = {
  plum: '#493B68',
  champagne: '#EFC58F',
  coral: '#E9A99D',
  white: '#FFFFFF',
} as const;