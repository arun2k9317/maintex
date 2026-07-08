import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { Palette, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RequestSummary } from '@/types';

import { Card } from './Card';
import { Text } from './Text';

/* ── Colour mapping per status ──────────────────────────── */

function useStatusColors() {
  const { isDark } = useTheme();
  return {
    pending: isDark ? Palette.sand400 : Palette.sand500,
    assigned: isDark ? Palette.navy400 : Palette.navy600,
    inProgress: isDark ? Palette.coral300 : Palette.coral500,
    completed: isDark ? '#30D158' : '#34C759',
    cancelled: isDark ? Palette.navy600 : Palette.navy300,
  };
}

/* ═══════════════════════════════════════════════════════════
   StatusDonut — animated ring chart
   ═══════════════════════════════════════════════════════════ */

interface StatusDonutProps {
  summary: RequestSummary;
  /** Outer diameter in points. */
  size?: number;
  /** Ring thickness in points. */
  strokeWidth?: number;
}

/**
 * A donut chart built from layered semi-circle Views.
 *
 * The approach: we create one "segment" per status. Each segment is an
 * absolutely-positioned View whose `borderRadius` turns it into a half-ring,
 * then we rotate it into the correct position.
 */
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
  const half = size / 2;
  const inner = size - strokeWidth * 2;

  // Build cumulative rotation angles.
  let cumulative = 0;
  const arcs = segments.map((seg) => {
    const angle = (seg.value / total) * 360;
    const start = cumulative;
    cumulative += angle;
    return { ...seg, startAngle: start, sweepAngle: angle };
  });

  // Animation.
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [summary]);

  return (
    <Card style={styles.donutCard}>
      <Text variant="heading">Status Overview</Text>

      <View style={styles.donutRow}>
        {/* ── Ring ──────────────────────────────────────── */}
        <View style={[styles.ring, { width: size, height: size }]}>
          {/* Background track */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: colors.surfaceElevated,
              },
            ]}
          />

          {/* Segments */}
          {arcs.map((arc) => (
            <DonutSegment
              key={arc.key}
              size={size}
              strokeWidth={strokeWidth}
              startAngle={arc.startAngle}
              sweepAngle={arc.sweepAngle}
              color={arc.color}
              animValue={anim}
            />
          ))}

          {/* Centre circle to clip inner ring */}
          <View
            style={[
              styles.ringCenter,
              {
                width: inner,
                height: inner,
                borderRadius: inner / 2,
                backgroundColor: colors.surface,
              },
            ]}
          />

          {/* Centre label */}
          <View style={styles.ringLabel}>
            <Text variant="display" style={{ fontSize: 28, lineHeight: 32 }}>
              {summary.total}
            </Text>
            <Text variant="caption" color="textSecondary">
              Total
            </Text>
          </View>
        </View>

        {/* ── Legend ────────────────────────────────────── */}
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

/* ── Donut segment (half-circle clipping technique) ──── */

interface SegmentProps {
  size: number;
  strokeWidth: number;
  startAngle: number;
  sweepAngle: number;
  color: string;
  animValue: Animated.Value;
}

function DonutSegment({
  size,
  strokeWidth,
  startAngle,
  sweepAngle,
  color,
  animValue,
}: SegmentProps) {
  const half = size / 2;

  // We render at most two halves (one per 180°).
  const renderHalf = (rotation: number, clip: number) => {
    const rotate = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', `${rotation}deg`],
    });

    return (
      <View
        style={[
          StyleSheet.absoluteFill,
          { overflow: 'hidden' },
          clip <= 180 && {
            // clip to left half
            width: half,
          },
          clip > 180 && {
            // clip to right half
            left: half,
            width: half,
          },
        ]}
      >
        <Animated.View
          style={[
            {
              width: size,
              height: size,
              borderRadius: half,
              borderWidth: strokeWidth,
              borderColor: 'transparent',
              position: 'absolute',
              left: clip > 180 ? -half : 0,
            },
            clip <= 180 && {
              borderTopColor: color,
              borderRightColor: color,
            },
            clip > 180 && {
              borderBottomColor: color,
              borderLeftColor: color,
            },
            { transform: [{ rotate }] },
          ]}
        />
      </View>
    );
  };

  if (sweepAngle <= 180) {
    // Single half.
    return renderHalf(startAngle + sweepAngle - 90, 1);
  }

  // Two halves for arcs > 180°.
  return (
    <>
      {renderHalf(startAngle + 180 - 90, 1)}
      {renderHalf(startAngle + sweepAngle - 90, 270)}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   StatusProgressBar — stacked horizontal bar chart
   ═══════════════════════════════════════════════════════════ */

interface StatusProgressBarProps {
  summary: RequestSummary;
  style?: ViewStyle;
}

/**
 * Compact stacked bar showing the proportion of each status.
 * Good for embedding inside smaller card layouts.
 */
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

  // Animated width values.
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

      {/* ── Stacked bar ─────────────────────────────── */}
      <View
        style={[
          styles.barTrack,
          { backgroundColor: colors.surfaceElevated },
        ]}
      >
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

      {/* ── Inline legend ───────────────────────────── */}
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

/* ═══════════════════════════════════════════════════════════
   Styles
   ═══════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  /* Donut */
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
  ringCenter: {
    position: 'absolute',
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

  /* Progress bar */
  barCard: { gap: Spacing.md },
  barTrack: {
    height: 14,
    borderRadius: Radius.pill,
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
