import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RequestSummary } from '@/types';

import { Card } from './Card';
import { Text } from './Text';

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

  return (
    <Card style={styles.donutCard}>
      <Text variant="heading">Status Overview</Text>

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
});