import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DailyWorkUpdate } from '@/services/dailyWork';
import type { RequestSummary } from '@/types';
import {
  aggregateMonthlyMetrics,
  breakdownByWorkType,
  formatCompactInr,
  getPeriodBounds,
  summarizePeriod,
  filterUpdatesInPeriod,
} from '@/utils/workReports';

import { Card } from './Card';
import { Text } from './Text';

type OverviewView = 'status' | 'volume' | 'revenue' | 'types';

const OVERVIEW_VIEWS: { id: OverviewView; label: string }[] = [
  { id: 'status', label: 'Tickets' },
  { id: 'volume', label: 'Jobs' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'types', label: 'Mix' },
];

const WORK_TYPE_COLORS = [
  '#5B4FC7',
  '#2D9CDB',
  '#27AE60',
  '#F2994A',
  '#EB5757',
  '#9B51E0',
  '#56CCF2',
  '#6FCF97',
  '#BB6BD9',
];

function useStatusColors() {
  const { colors } = useTheme();
  return {
    pending: colors.statusWarning,
    assigned: colors.statusInfo,
    inProgress: colors.accentSecondary,
    completed: colors.statusSuccess,
    cancelled: colors.textTertiary,
  };
}

interface StatusDonutProps {
  summary: RequestSummary;
  size?: number;
  strokeWidth?: number;
}

/** Donut chart with SVG strokes so every status segment matches the legend. */
export function StatusDonut({
  summary,
  size = 160,
  strokeWidth = 18,
}: StatusDonutProps) {
  return (
    <Card style={styles.donutCard}>
      <Text variant="heading">Status Overview</Text>
      <StatusDonutBody summary={summary} size={size} strokeWidth={strokeWidth} />
    </Card>
  );
}

function StatusDonutBody({
  summary,
  size = 160,
  strokeWidth = 18,
}: StatusDonutProps) {
  const { colors } = useTheme();
  const statusColors = useStatusColors();

  const segments = [
    { key: 'pending', value: summary.pending, color: statusColors.pending, label: 'Pending' },
    { key: 'assigned', value: summary.assigned, color: statusColors.assigned, label: 'Assigned' },
    { key: 'inProgress', value: summary.inProgress, color: statusColors.inProgress, label: 'In Progress' },
    { key: 'completed', value: summary.completed, color: statusColors.completed, label: 'Completed' },
    { key: 'cancelled', value: summary.cancelled, color: statusColors.cancelled, label: 'Cancelled' },
  ].filter((s) => s.value > 0);

  const total = summary.total || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let offsetAcc = 0;
  const arcs = segments.map((seg) => {
    const length = (seg.value / total) * circumference;
    const dashOffset = -offsetAcc;
    offsetAcc += length;
    return { ...seg, length, dashOffset };
  });

  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [summary]);

  if (segments.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text variant="body" color="textSecondary">
          No service tickets yet. Status breakdown appears when requests are logged.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.donutRow}>
      <Animated.View style={[styles.ring, { width: size, height: size, opacity: anim }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={colors.surfaceSecondary}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <G rotation="-90" originX={center} originY={center}>
            {arcs.map((arc) => (
              <Circle
                key={arc.key}
                cx={center}
                cy={center}
                r={radius}
                stroke={arc.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeLinecap="butt"
                strokeDasharray={`${arc.length} ${Math.max(0, circumference - arc.length)}`}
                strokeDashoffset={arc.dashOffset}
              />
            ))}
          </G>
        </Svg>

        <View style={styles.ringLabel}>
          <Text variant="display" style={{ fontSize: 28, lineHeight: 32 }}>
            {summary.total}
          </Text>
          <Text variant="caption" color="textSecondary">
            Total
          </Text>
        </View>
      </Animated.View>

      <View style={styles.legend}>
        {arcs.map((arc) => (
          <View key={arc.key} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: arc.color }]} />
            <View style={styles.legendText}>
              <Text variant="caption" color="textSecondary">
                {arc.label}
              </Text>
              <Text variant="label">{arc.value}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

interface VerticalBarChartProps {
  data: { label: string; value: number; display?: string }[];
  barColor: string;
  trackColor: string;
}

const V_BAR_TRACK_HEIGHT = 108;

function VerticalBarChart({ data, barColor, trackColor }: VerticalBarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <View style={styles.vBarChart}>
      <View style={styles.vBarRow}>
        {data.map((d) => {
          const pct = d.value / max;
          const fillH = d.value > 0 ? Math.max(6, Math.round(V_BAR_TRACK_HEIGHT * pct)) : 0;
          return (
            <View key={d.label} style={styles.vBarCol}>
              <Text variant="caption" color="textSecondary" style={styles.vBarValue} numberOfLines={1}>
                {d.display ?? (d.value > 0 ? String(d.value) : '—')}
              </Text>
              <View style={[styles.vBarTrack, { height: V_BAR_TRACK_HEIGHT, backgroundColor: trackColor }]}>
                <View
                  style={[
                    styles.vBarFill,
                    {
                      height: fillH,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>
              <Text variant="caption" color="textSecondary" style={styles.vBarLabel}>
                {d.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

interface StatusOverviewCardProps {
  summary: RequestSummary;
  dailyWorkUpdates?: DailyWorkUpdate[];
}

export function StatusOverviewCard({ summary, dailyWorkUpdates = [] }: StatusOverviewCardProps) {
  const { colors } = useTheme();
  const [view, setView] = useState<OverviewView>('status');

  const monthMetrics = useMemo(
    () => aggregateMonthlyMetrics(dailyWorkUpdates, 6),
    [dailyWorkUpdates],
  );
  const workTypes = useMemo(() => breakdownByWorkType(dailyWorkUpdates, 6), [dailyWorkUpdates]);

  const monthKpi = useMemo(() => {
    const bounds = getPeriodBounds(new Date(), 'monthly');
    const rows = filterUpdatesInPeriod(dailyWorkUpdates, bounds.start, bounds.end);
    return summarizePeriod(rows);
  }, [dailyWorkUpdates]);

  const subtitle =
    view === 'status'
      ? 'Service request pipeline'
      : view === 'volume'
        ? 'Completed field jobs · last 6 months'
        : view === 'revenue'
          ? 'Company earnings · last 6 months'
          : 'Job mix by work type · last 6 months';

  return (
    <Card style={styles.donutCard}>
      <View style={styles.overviewHeader}>
        <Text variant="heading">Status Overview</Text>
        <Text variant="caption" color="textSecondary">
          {subtitle}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.viewTabs, { backgroundColor: colors.surfaceElevated }]}
      >
        {OVERVIEW_VIEWS.map((tab) => {
          const active = view === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setView(tab.id)}
              style={[
                styles.viewTab,
                active && { backgroundColor: colors.surface },
              ]}
            >
              <Text
                variant="caption"
                style={{
                  fontWeight: active ? '700' : '500',
                  color: active ? colors.text : colors.textSecondary,
                }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {view === 'status' && <StatusDonutBody summary={summary} size={148} strokeWidth={16} />}

      {view === 'volume' && (
        <>
          {monthMetrics.every((m) => m.completedJobs === 0) ? (
            <View style={styles.emptyChart}>
              <Text variant="body" color="textSecondary">
                Log completed work under Daily Work to see monthly job volume.
              </Text>
            </View>
          ) : (
            <VerticalBarChart
              trackColor={colors.surfaceSecondary}
              barColor={colors.statusSuccess}
              data={monthMetrics.map((m) => ({
                label: m.label,
                value: m.completedJobs,
                display: String(m.completedJobs),
              }))}
            />
          )}
          <View style={[styles.kpiStrip, { borderTopColor: colors.border }]}>
            <Text variant="caption" color="textSecondary">
              This month
            </Text>
            <Text variant="label">
              {monthKpi.completed} completed · {monthKpi.ongoing} ongoing
            </Text>
          </View>
        </>
      )}

      {view === 'revenue' && (
        <>
          {monthMetrics.every((m) => m.revenue === 0) ? (
            <View style={styles.emptyChart}>
              <Text variant="body" color="textSecondary">
                Add company amounts on Daily Work entries to track monthly revenue.
              </Text>
            </View>
          ) : (
            <VerticalBarChart
              trackColor={colors.surfaceSecondary}
              barColor={colors.accent}
              data={monthMetrics.map((m) => ({
                label: m.label,
                value: m.revenue,
                display: m.revenue > 0 ? formatCompactInr(m.revenue) : '—',
              }))}
            />
          )}
          <View style={[styles.kpiStrip, { borderTopColor: colors.border }]}>
            <Text variant="caption" color="textSecondary">
              This month earnings
            </Text>
            <Text variant="label" style={{ color: colors.accent }}>
              {formatCompactInr(monthKpi.companyTotal)}
            </Text>
          </View>
        </>
      )}

      {view === 'types' && (
        <>
          {workTypes.length === 0 ? (
            <View style={styles.emptyChart}>
              <Text variant="body" color="textSecondary">
                Work-type breakdown appears once Daily Work is logged.
              </Text>
            </View>
          ) : (
            <View style={styles.typeList}>
              {workTypes.slice(0, 7).map((row, i) => (
                <View key={row.workType} style={styles.typeRow}>
                  <View style={styles.typeLabelRow}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: WORK_TYPE_COLORS[i % WORK_TYPE_COLORS.length] },
                      ]}
                    />
                    <Text variant="caption" style={styles.typeName} numberOfLines={1}>
                      {row.workType}
                    </Text>
                    <Text variant="caption" color="textSecondary">
                      {row.jobs} · {Math.round(row.share * 100)}%
                    </Text>
                  </View>
                  <View style={[styles.typeTrack, { backgroundColor: colors.surfaceSecondary }]}>
                    <View
                      style={[
                        styles.typeFill,
                        {
                          width: `${Math.max(row.share * 100, 4)}%`,
                          backgroundColor: WORK_TYPE_COLORS[i % WORK_TYPE_COLORS.length],
                        },
                      ]}
                    />
                  </View>
                  <Text variant="caption" color="textSecondary">
                    {formatCompactInr(row.revenue)} company · {row.completed} done
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </Card>
  );
}

interface StatusProgressBarProps {
  summary: RequestSummary;
  style?: ViewStyle;
}

export function StatusProgressBar({ summary, style }: StatusProgressBarProps) {
  const { colors } = useTheme();
  const statusColors = useStatusColors();

  const total = summary.total || 1;
  const segments = [
    { key: 'completed', value: summary.completed, color: statusColors.completed, label: 'Completed' },
    { key: 'inProgress', value: summary.inProgress, color: statusColors.inProgress, label: 'In Progress' },
    { key: 'assigned', value: summary.assigned, color: statusColors.assigned, label: 'Assigned' },
    { key: 'pending', value: summary.pending, color: statusColors.pending, label: 'Pending' },
    { key: 'cancelled', value: summary.cancelled, color: statusColors.cancelled, label: 'Cancelled' },
  ].filter((s) => s.value > 0);

  const anims = useRef(segments.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(
      80,
      anims.map((a, i) =>
        Animated.timing(a, {
          toValue: (segments[i]?.value ?? 0) / total,
          duration: 600,
          useNativeDriver: false,
        }),
      ),
    ).start();
  }, [summary]);

  return (
    <Card style={StyleSheet.flatten([styles.barCard, style])}>
      <Text variant="heading">Progress</Text>

      <View style={[styles.barTrack, { backgroundColor: colors.surfaceSecondary }]}>
        {segments.map((seg, i) => (
          <Animated.View
            key={seg.key}
            style={[
              styles.barSegment,
              {
                backgroundColor: seg.color,
                flex: anims[i],
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.barLegend}>
        {segments.map((seg) => (
          <View key={seg.key} style={styles.barLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
            <Text variant="caption" color="textSecondary">
              {seg.label}
            </Text>
            <Text variant="caption" style={{ fontWeight: '700' }}>
              {seg.value}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  donutCard: { gap: Spacing.md },
  donutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  ring: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringLabel: {
    position: 'absolute',
    alignItems: 'center',
  },
  legend: { flex: 1, gap: Spacing.sm },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barCard: { gap: Spacing.md },
  barTrack: {
    height: 14,
    borderRadius: Radius.full,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  barSegment: {
    height: '100%',
  },
  barLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    rowGap: Spacing.xs,
  },
  barLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  overviewHeader: { gap: 2 },
  viewTabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    gap: 4,
  },
  viewTab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  emptyChart: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xs,
  },
  vBarChart: { paddingTop: Spacing.xs },
  vBarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  vBarCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  vBarValue: {
    fontSize: 11,
    fontWeight: '600',
    minHeight: 16,
  },
  vBarTrack: {
    width: '72%',
    maxWidth: 36,
    borderRadius: Radius.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  vBarFill: {
    width: '100%',
    borderRadius: Radius.sm,
  },
  vBarLabel: {
    fontSize: 11,
  },
  kpiStrip: {
    borderTopWidth: 1,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  typeList: { gap: Spacing.md },
  typeRow: { gap: 4 },
  typeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  typeName: {
    flex: 1,
    fontWeight: '600',
  },
  typeTrack: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  typeFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});