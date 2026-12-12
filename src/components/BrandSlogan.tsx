import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import { Text } from './Text';

export type BrandSloganVariant = 'hero' | 'header';

export interface BrandSloganProps {
  /** hero = quoted tagline for login; header = subtle in-app tagline (no quotes). */
  variant?: BrandSloganVariant;
  align?: 'left' | 'center';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const SLOGAN = 'made to maintain';

export function BrandSlogan({
  variant = 'header',
  align = 'left',
  style,
  textStyle,
}: BrandSloganProps) {
  const { colors, isDark } = useTheme();
  const sloganColor = isDark ? colors.accent : colors.primary;
  const centered = align === 'center';
  const isHero = variant === 'hero';

  return (
    <View style={[styles.wrap, centered && styles.wrapCenter, style]}>
      {isHero ? (
        <Text style={[styles.quoteLine, centered && styles.quoteLineCenter]}>
          <Text style={[styles.quoteMark, { color: colors.accent }]}>“</Text>
          <Text style={[styles.sloganHero, { color: sloganColor }, textStyle]}>{SLOGAN}</Text>
          <Text style={[styles.quoteMark, { color: colors.accent }]}>”</Text>
        </Text>
      ) : (
        <Text
          style={[
            styles.sloganHeader,
            { color: sloganColor },
            centered && styles.quoteLineCenter,
            textStyle,
          ]}
        >
          {SLOGAN}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 2,
    alignSelf: 'stretch',
  },
  wrapCenter: {
    alignSelf: 'center',
  },
  quoteLine: {},
  quoteLineCenter: {
    textAlign: 'center',
  },
  quoteMark: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '600',
  },
  sloganHero: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    fontStyle: 'italic',
    letterSpacing: 0.8,
    textTransform: 'lowercase',
  },
  sloganHeader: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontStyle: 'italic',
    letterSpacing: 0.5,
    textTransform: 'lowercase',
    opacity: 0.92,
  },
});