import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppBrandMark } from './AppBrandMark';
import { MaintexAmbience } from './MaintexAmbience';
import { Text } from './Text';

interface ScreenProps {
  title?: string;
  subtitle?: string;
  /** Logo + wordmark row above the title (dashboard chrome). */
  showBrand?: boolean;
  /** Optional element rendered on the right of the header (e.g. a button). */
  headerRight?: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: ReactNode;
}

/** Standard page chrome: safe-area, background, and an optional title header. */
export function Screen({
  title,
  subtitle,
  showBrand = false,
  headerRight,
  scroll = true,
  refreshing = false,
  onRefresh,
  children,
}: ScreenProps) {
  const { colors } = useTheme();
  const hasHeader = showBrand || title || subtitle || headerRight;

  const body = (
    <View style={styles.body}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {hasHeader && (
        <View
          style={[
            styles.header,
            showBrand && [
              styles.headerBranded,
              { borderBottomColor: colors.divider },
            ],
          ]}
        >
          {showBrand && <MaintexAmbience style={styles.headerAmbience} />}

          <View style={styles.headerContent}>
            {showBrand && (
              <View style={styles.brandRow}>
                <AppBrandMark />
                {headerRight ? (
                  <View style={styles.brandActions}>{headerRight}</View>
                ) : null}
              </View>
            )}
            {(title || subtitle || (!showBrand && headerRight)) && (
              <View style={[styles.titleRow, showBrand && styles.titleRowBelowBrand]}>
                <View style={styles.headerText}>
                  {title && (
                    <Text variant="title" numberOfLines={2}>
                      {title}
                    </Text>
                  )}
                  {subtitle && (
                    <Text variant="caption" color="textSecondary">
                      {subtitle}
                    </Text>
                  )}
                </View>
                {!showBrand && headerRight}
              </View>
            )}
          </View>
        </View>
      )}
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.tint}
                colors={[colors.tint]}
              />
            ) : undefined
          }
        >
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    position: 'relative',
    overflow: 'hidden',
  },
  headerBranded: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.xs,
  },
  headerAmbience: {
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
  },
  headerContent: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  titleRowBelowBrand: {
    paddingTop: Spacing.xs,
  },
  brandActions: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexShrink: 0,
    paddingTop: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  headerText: { flex: 1, gap: 2 },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  body: { gap: Spacing.md },
});
