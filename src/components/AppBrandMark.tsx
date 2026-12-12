import { Image, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { BrandSlogan } from './BrandSlogan';
import { Text } from './Text';

const LOGO_SOURCE = require('../../assets/images/m_icon_logo.png');

const HEADER_LOGO = 72;

export interface AppBrandMarkProps {
  variant?: 'header' | 'compact';
}

export function AppBrandMark({ variant = 'header' }: AppBrandMarkProps) {
  const { colors } = useTheme();
  const compact = variant === 'compact';
  const logoSize = compact ? 40 : HEADER_LOGO;

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <Image
        source={LOGO_SOURCE}
        style={[styles.logo, { width: logoSize, height: logoSize }]}
        resizeMode="contain"
        accessibilityLabel="Maintex logo"
      />

      {!compact && (
        <View style={styles.textBlock}>
          <Text variant="heading" style={[styles.wordmark, { color: colors.text }]}>
            maintex
          </Text>
          <BrandSlogan variant="header" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  logo: {
    flexShrink: 0,
  },
  rowCompact: {
    gap: Spacing.xs,
  },
  textBlock: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    paddingTop: 2,
  },
  wordmark: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'lowercase',
  },
});