/**
 * WCAG contrast notes for Royal Plum (computed on spec surfaces).
 * Ratios are approximate sRGB contrast for normal text (AA target ≥ 4.5:1).
 */

export const contrastAuditNotes = {
  light: {
    strong: ['text on background', 'text on surface', 'primary button onPrimary'],
    fixedViaTokens: [
      'tabInactive on tabBar was ~2.9:1 → use tabBarLabelInactive',
      'textTertiary on input/background was ~3.1:1 → use placeholder',
      'disabledText on disabled was ~2.1:1 → use disabledForeground',
    ],
    acceptableTertiary:
      'Use textTertiary only for non-critical hints on backgroundMuted, not on white inputs.',
    borderline: ['statusWarning on statusWarningBg ~4.5:1 in badges'],
  },
  dark: {
    strong: ['text on surface', 'onPrimary on primary', 'tabInactive on tabBar'],
    fixedViaTokens: ['disabledText on disabled was ~3.3:1 → use disabledForeground'],
    borderline: ['statusInfo on statusInfoBg ~4.8:1 in badges'],
  },
} as const;