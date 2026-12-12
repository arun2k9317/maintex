/**
 * Royal Plum — authoritative semantic colour tokens.
 * Do not substitute hex values; extend with new named tokens only when required.
 */

export const lightColors = {
  background: '#F7F5FA',
  backgroundMuted: '#F0EDF6',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceSecondary: '#EAE6F2',
  text: '#302744',
  textSecondary: '#655B7C',
  textTertiary: '#9189A4',
  textInverse: '#FFFFFF',
  border: '#DED8E9',
  divider: '#EAE6EF',
  borderStrong: '#DED8E9',
  primary: '#493B68',
  onPrimary: '#FFFFFF',
  primaryPressed: '#382C54',
  accent: '#EFC58F',
  accentMuted: '#FAEFDF',
  accentText: '#302744',
  /** Text on `accentMuted` surfaces */
  accentMutedText: '#302744',
  accentSecondary: '#E9A99D',
  accentSecondaryMuted: '#F9EAE7',
  accentSecondaryText: '#302744',
  tint: '#493B68',
  tabActive: '#493B68',
  tabInactive: '#9C95B0',
  tabBar: '#FFFFFF',
  tabBarBorder: '#DED8E9',
  statusSuccess: '#21865D',
  statusSuccessBg: '#E7F5ED',
  statusWarning: '#98631C',
  statusWarningBg: '#FBF1DE',
  statusDanger: '#BD5157',
  statusDangerBg: '#FAE9E9',
  statusInfo: '#496EA8',
  statusInfoBg: '#EAF0FA',
  disabled: '#E8E5ED',
  disabledText: '#A29CAF',
  inputBackground: '#FFFFFF',
  inputBorder: '#DED8E9',
  overlay: '#20183266',
  skeleton: '#EAE6F2',
  /** Placeholder text — AA on `inputBackground` (light `textTertiary` is too faint on white). */
  placeholder: '#655B7C',
  /** Inactive bottom-tab labels — AA on `tabBar` (light `tabInactive` is too faint on white). */
  tabBarLabelInactive: '#655B7C',
  /** Labels on `disabled` fills — AA for button/input disabled states. */
  disabledForeground: '#655B7C',
} as const;

export const darkColors = {
  background: '#19162E',
  backgroundMuted: '#25203D',
  surface: '#302949',
  surfaceElevated: '#3D3558',
  surfaceSecondary: '#35304E',
  text: '#F7F5FC',
  textSecondary: '#C4BDD6',
  textTertiary: '#A49BB9',
  textInverse: '#241C32',
  border: '#514767',
  divider: '#403851',
  borderStrong: '#514767',
  primary: '#EFC58F',
  onPrimary: '#241C32',
  primaryPressed: '#DDB77F',
  accent: '#EFC58F',
  accentMuted: '#493C50',
  accentText: '#241C32',
  accentMutedText: '#EFC58F',
  accentSecondary: '#E9A99D',
  accentSecondaryMuted: '#49333F',
  accentSecondaryText: '#241C32',
  tint: '#EFC58F',
  tabActive: '#EFC58F',
  tabInactive: '#A49BB9',
  tabBar: '#25203D',
  tabBarBorder: '#403851',
  statusSuccess: '#52C995',
  statusSuccessBg: '#253F39',
  statusWarning: '#E9B86E',
  statusWarningBg: '#493B2C',
  statusDanger: '#F08F83',
  statusDangerBg: '#493039',
  statusInfo: '#8EAAE1',
  statusInfoBg: '#303B56',
  disabled: '#39334B',
  disabledText: '#89829D',
  inputBackground: '#25203D',
  inputBorder: '#514767',
  overlay: '#08061499',
  skeleton: '#39334F',
  placeholder: '#A49BB9',
  tabBarLabelInactive: '#A49BB9',
  disabledForeground: '#C4BDD6',
} as const;

export type ThemeColorToken = keyof typeof lightColors;
export type ThemeColors = typeof lightColors | typeof darkColors;

export const Colors = {
  light: lightColors,
  dark: darkColors,
} as const;

export type ThemeName = keyof typeof Colors;