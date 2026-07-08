import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { AmcServiceUsage } from '@/types';

import { Text } from './Text';

interface AmcTrackerProps {
  title?: string;
  usageList: AmcServiceUsage[];
}

export function AmcTracker({ title, usageList }: AmcTrackerProps) {
  const { colors, isDark } = useTheme();

  if (!usageList || usageList.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {title && (
        <Text variant="heading" style={styles.title}>
          {title}
        </Text>
      )}

      <View style={styles.list}>
        {usageList.map((item) => {
          const ratio = item.allowed > 0 ? item.completed / item.allowed : 0;
          const percent = Math.min(100, Math.round(ratio * 100));
          const isExhausted = item.completed >= item.allowed;
          const isStarted = item.completed > 0;

          // Determine progress bar and text color based on usage
          let progressColor: string = colors.accent;
          if (isExhausted) {
            progressColor = colors.statusWarning;
          } else if (isStarted) {
            progressColor = colors.statusSuccess;
          }

          return (
            <View key={item.categoryKey} style={styles.row}>
              {/* Row Header: Icon + Name, and counts */}
              <View style={styles.header}>
                <View style={styles.labelGroup}>
                  <View style={[styles.iconWrap, { backgroundColor: isDark ? colors.surfaceElevated : colors.background }]}>
                    <Ionicons
                      name={item.icon as any}
                      size={18}
                      color={isExhausted ? colors.statusWarning : colors.text}
                    />
                  </View>
                  <Text variant="body" style={{ fontWeight: '500' }}>
                    {item.categoryLabel}
                  </Text>
                </View>

                <View style={styles.countGroup}>
                  <Text variant="body" style={{ fontWeight: '700' }}>
                    {item.completed}
                    <Text variant="caption" color="textSecondary">
                      {` / ${item.allowed}`}
                    </Text>
                  </Text>
                </View>
              </View>

              {/* Progress Track */}
              <View style={[styles.track, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${percent}%`,
                      backgroundColor: progressColor,
                    },
                  ]}
                />
              </View>

              {/* Caption details */}
              <View style={styles.footer}>
                <Text variant="caption" color="textSecondary">
                  {isExhausted
                    ? 'Quota fully utilized'
                    : `${item.pending} of ${item.allowed} remaining`}
                </Text>
                {percent > 0 && (
                  <Text variant="caption" style={{ fontWeight: '600', color: progressColor }}>
                    {percent}% used
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  title: {
    marginTop: Spacing.xs,
    fontSize: 16,
  },
  list: {
    gap: Spacing.md,
  },
  row: {
    gap: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countGroup: {
    alignItems: 'flex-end',
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
