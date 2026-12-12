import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DailyWorkUpdate } from '@/services/dailyWork';
import { formatDateDDMMYYYY } from '@/utils/date';
import {
  filterUpdatesInPeriod,
  getPeriodBounds,
  summarizePeriod,
} from '@/utils/workReports';

import { Badge } from './Badge';
import { Card } from './Card';
import { Text } from './Text';

export interface DailyWorkOverviewCardProps {
  updates?: DailyWorkUpdate[];
  loading?: boolean;
  onViewAll?: () => void;
  onViewReports?: () => void;
}

const formatCurrency = (n: number) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function DailyWorkOverviewCard({
  updates = [],
  loading,
  onViewAll,
  onViewReports,
}: DailyWorkOverviewCardProps) {
  const { colors } = useTheme();
  const today = useMemo(() => new Date(), []);

  const { todayItems, todaySummary, weekSummary, weekLabel } = useMemo(() => {
    const dayBounds = getPeriodBounds(today, 'daily');
    const weekBounds = getPeriodBounds(today, 'weekly');
    const todayRows = filterUpdatesInPeriod(updates, dayBounds.start, dayBounds.end);
    const weekRows = filterUpdatesInPeriod(updates, weekBounds.start, weekBounds.end);
    const wBounds = weekBounds;
    return {
      todayItems: todayRows.slice(0, 4),
      todaySummary: summarizePeriod(todayRows),
      weekSummary: summarizePeriod(weekRows),
      weekLabel: `${formatDateDDMMYYYY(wBounds.start)} – ${formatDateDDMMYYYY(wBounds.end)}`,
    };
  }, [updates, today]);

  if (loading) {
    return (
      <Card style={styles.card}>
        <ActivityIndicator color={colors.tint} />
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Ionicons name="clipboard-outline" size={20} color={colors.text} />
          <Text variant="heading">Field work today</Text>
        </View>
        {onViewAll ? (
          <Pressable onPress={onViewAll} hitSlop={8} style={styles.linkBtn}>
            <Text variant="label" style={{ color: colors.tint }}>
              Daily Work
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.tint} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.metrics}>
        <View style={[styles.metricTile, { backgroundColor: colors.surfaceElevated }]}>
          <Text variant="display" style={styles.metricValue}>
            {todaySummary.totalJobs}
          </Text>
          <Text variant="caption" color="textSecondary">
            Jobs today
          </Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: colors.surfaceElevated }]}>
          <Text variant="display" style={styles.metricValue}>
            {formatCurrency(todaySummary.companyTotal)}
          </Text>
          <Text variant="caption" color="textSecondary">
            Company
          </Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: colors.surfaceElevated }]}>
          <Text variant="display" style={[styles.metricValue, styles.metricValueSm]}>
            {formatCurrency(todaySummary.workerTotal)}
          </Text>
          <Text variant="caption" color="textSecondary">
            Workers paid
          </Text>
        </View>
      </View>

      <Text variant="caption" color="textSecondary" style={styles.weekLine}>
        This week ({weekLabel}): {weekSummary.totalJobs} jobs ·{' '}
        {formatCurrency(weekSummary.companyTotal)} company
      </Text>

      {todaySummary.totalJobs === 0 ? (
        <View style={[styles.emptyBox, { borderColor: colors.border }]}>
          <Ionicons name="add-circle-outline" size={22} color={colors.textSecondary} />
          <Text variant="caption" color="textSecondary" style={styles.emptyText}>
            No jobs logged for today yet. Open Daily Work to add a visit.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {todayItems.map((item) => (
            <View
              key={item.id}
              style={[styles.workRow, { borderBottomColor: colors.border }]}
            >
              <View style={styles.workMain}>
                <Text variant="label" numberOfLines={1}>
                  {item.clientName}
                </Text>
                <Text variant="caption" color="textSecondary" numberOfLines={1}>
                  {item.workType} · {item.location}
                </Text>
                <Text variant="caption" color="textSecondary" numberOfLines={1}>
                  {item.attendedStaff}
                </Text>
              </View>
              <View style={styles.workAside}>
                <Badge
                  label={item.workStatus === 'completed' ? 'Done' : 'Ongoing'}
                  tone={item.workStatus === 'completed' ? 'accent' : 'coral'}
                />
                <Text variant="caption" style={{ color: colors.tint, marginTop: Spacing.xs }}>
                  {formatCurrency(item.amountForCompany)}
                </Text>
              </View>
            </View>
          ))}
          {todaySummary.totalJobs > todayItems.length ? (
            <Pressable onPress={onViewAll} style={styles.moreRow}>
              <Text variant="caption" style={{ color: colors.tint }}>
                +{todaySummary.totalJobs - todayItems.length} more today
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {onViewReports ? (
        <Pressable
          onPress={onViewReports}
          style={[styles.reportsRow, { backgroundColor: colors.accentMuted }]}
        >
          <Ionicons name="bar-chart-outline" size={18} color={colors.tint} />
          <Text variant="label" color="accentMutedText" style={{ flex: 1 }}>
            Weekly & monthly reports
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.tint} />
        </Pressable>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: Spacing.md,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metrics: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metricTile: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontSize: 22,
    lineHeight: 26,
  },
  metricValueSm: {
    fontSize: 18,
    lineHeight: 22,
  },
  weekLine: {
    marginTop: -Spacing.xs,
  },
  emptyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emptyText: {
    flex: 1,
  },
  list: {
    gap: 0,
  },
  workRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  workMain: {
    flex: 1,
    gap: 2,
  },
  workAside: {
    alignItems: 'flex-end',
    maxWidth: 100,
  },
  moreRow: {
    paddingTop: Spacing.sm,
    alignItems: 'center',
  },
  reportsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
});