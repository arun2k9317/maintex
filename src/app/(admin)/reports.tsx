import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Badge, Card, EmptyState, Screen, StatCard, Text } from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listDailyWorkUpdates } from '@/services/dailyWork';
import { formatDateDDMMYYYY } from '@/utils/date';
import {
  type ReportPeriod,
  type ReportView,
  breakdownByClient,
  breakdownByWorker,
  filterUpdatesInPeriod,
  formatPeriodLabel,
  getPeriodBounds,
  shiftReference,
  summarizePeriod,
} from '@/utils/workReports';

const PERIODS: { id: ReportPeriod; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

const VIEWS: { id: ReportView; label: string }[] = [
  { id: 'summary', label: 'All jobs' },
  { id: 'client', label: 'By client' },
  { id: 'worker', label: 'By worker' },
];

const formatCurrency = (n: number) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function AdminReports() {
  const { colors } = useTheme();
  const dailyWork = useAsync(() => listDailyWorkUpdates(), []);

  const [period, setPeriod] = useState<ReportPeriod>('weekly');
  const [view, setView] = useState<ReportView>('summary');
  const [refDate, setRefDate] = useState(() => new Date());

  const bounds = useMemo(() => getPeriodBounds(refDate, period), [refDate, period]);
  const periodLabel = useMemo(
    () => formatPeriodLabel(refDate, period, bounds),
    [refDate, period, bounds],
  );

  const inPeriod = useMemo(() => {
    const rows = dailyWork.data ?? [];
    return filterUpdatesInPeriod(rows, bounds.start, bounds.end);
  }, [dailyWork.data, bounds.start, bounds.end]);

  const summary = useMemo(() => summarizePeriod(inPeriod), [inPeriod]);
  const byClient = useMemo(() => breakdownByClient(inPeriod), [inPeriod]);
  const byWorker = useMemo(() => breakdownByWorker(inPeriod), [inPeriod]);

  const shift = (delta: -1 | 1) => {
    setRefDate((prev) => shiftReference(prev, period, delta));
  };

  const goToday = () => setRefDate(new Date());

  const isLoading = dailyWork.loading && !dailyWork.data;

  return (
    <Screen
      title="Reports"
      subtitle="Daily work — daily, weekly & monthly"
      refreshing={dailyWork.loading}
      onRefresh={() => dailyWork.reload()}
    >
      <Text variant="caption" color="textSecondary">
        PERIOD
      </Text>
      <View style={styles.chipRow}>
        {PERIODS.map((p) => {
          const active = period === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPeriod(p.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.accentMuted : colors.surfaceElevated,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text variant="label" color={active ? 'accentMutedText' : 'textSecondary'}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.navRow, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="Previous period">
          <Ionicons name="chevron-back" size={22} color={colors.tint} />
        </Pressable>
        <Pressable onPress={goToday} style={styles.navCenter}>
          <Text variant="label" style={styles.navLabel}>
            {periodLabel}
          </Text>
          <Text variant="caption" color="textSecondary">
            Tap for current {period === 'daily' ? 'day' : period === 'weekly' ? 'week' : 'month'}
          </Text>
        </Pressable>
        <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityLabel="Next period">
          <Ionicons name="chevron-forward" size={22} color={colors.tint} />
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <>
          <View style={styles.grid}>
            <StatCard label="Jobs" value={summary.totalJobs} hint={periodLabel} />
            <StatCard
              label="Completed"
              value={summary.completed}
              hint={summary.ongoing > 0 ? `${summary.ongoing} ongoing` : 'All closed'}
            />
            <StatCard label="Company" value={formatCurrency(summary.companyTotal)} hint="Billed / company" />
            <StatCard label="Workers" value={formatCurrency(summary.workerTotal)} hint="Paid to staff" />
          </View>

          <Text variant="caption" color="textSecondary" style={styles.sectionKicker}>
            BREAKDOWN
          </Text>
          <View style={styles.chipRow}>
            {VIEWS.map((v) => {
              const active = view === v.id;
              return (
                <Pressable
                  key={v.id}
                  onPress={() => setView(v.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accentMuted : colors.surfaceElevated,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text variant="label" color={active ? 'accentMutedText' : 'textSecondary'}>
                    {v.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {inPeriod.length === 0 ? (
            <EmptyState
              title="No work in this period"
              message="Log jobs under Daily Work or choose another date range."
            />
          ) : view === 'summary' ? (
            <>
              <Text variant="heading" style={styles.sectionTitle}>
                Job list ({inPeriod.length})
              </Text>
              {inPeriod.map((item) => (
                <Card key={item.id} style={styles.jobCard}>
                  <View style={styles.jobHeader}>
                    <Text variant="heading">{item.clientName}</Text>
                    <Badge
                      label={item.workStatus === 'completed' ? 'Completed' : 'Ongoing'}
                      tone={item.workStatus === 'completed' ? 'accent' : 'coral'}
                    />
                  </View>
                  <Text variant="caption" color="textSecondary">
                    {formatDateDDMMYYYY(item.workDate)} · {item.workType} · {item.location}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    Staff: {item.attendedStaff}
                  </Text>
                  <View style={styles.amountRow}>
                    <Text variant="label">Company {formatCurrency(item.amountForCompany)}</Text>
                    <Text variant="label" color="textSecondary">
                      Worker {formatCurrency(item.amountPaidToWorker)}
                    </Text>
                  </View>
                  {item.workRemarks ? (
                    <Text variant="caption" color="textSecondary" style={styles.remarks}>
                      {item.workRemarks}
                    </Text>
                  ) : null}
                </Card>
              ))}
            </>
          ) : view === 'client' ? (
            <>
              <Text variant="heading" style={styles.sectionTitle}>
                Clients ({byClient.length})
              </Text>
              {byClient.map((row) => (
                <Card key={row.key} style={styles.breakdownCard}>
                  <Text variant="heading">{row.clientName}</Text>
                  <Text variant="caption" color="textSecondary">
                    {row.jobs} job{row.jobs === 1 ? '' : 's'} · {row.completed} done · {row.ongoing} ongoing
                  </Text>
                  <View style={styles.amountRow}>
                    <Text variant="label">Company {formatCurrency(row.companyTotal)}</Text>
                    <Text variant="label" color="textSecondary">
                      Workers {formatCurrency(row.workerTotal)}
                    </Text>
                  </View>
                </Card>
              ))}
            </>
          ) : (
            <>
              <Text variant="heading" style={styles.sectionTitle}>
                Workers ({byWorker.length})
              </Text>
              <Text variant="caption" color="textSecondary" style={styles.workerNote}>
                Amounts are split evenly when multiple staff attended the same job.
              </Text>
              {byWorker.map((row) => (
                <Card key={row.workerName} style={styles.breakdownCard}>
                  <Text variant="heading">{row.workerName}</Text>
                  <Text variant="caption" color="textSecondary">
                    {row.jobs} job{row.jobs === 1 ? '' : 's'} · {row.completed} done · {row.ongoing} ongoing
                  </Text>
                  <View style={styles.amountRow}>
                    <Text variant="label">Paid {formatCurrency(row.workerTotal)}</Text>
                    <Text variant="label" color="textSecondary">
                      Company share {formatCurrency(row.companyTotal)}
                    </Text>
                  </View>
                </Card>
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  chip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.lg,
  },
  navCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
  },
  navLabel: {
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  sectionKicker: {
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  loader: {
    paddingVertical: Spacing.xxl,
  },
  jobCard: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  jobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
    gap: Spacing.md,
  },
  remarks: {
    marginTop: Spacing.xs,
  },
  breakdownCard: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  workerNote: {
    marginBottom: Spacing.sm,
  },
});