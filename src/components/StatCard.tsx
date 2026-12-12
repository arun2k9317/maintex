import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Card } from './Card';
import { Text } from './Text';

interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
}

/** Compact metric tile for dashboards. Designed to sit in a 2-up grid. */
export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <Card style={styles.card}>
      <Text variant="metadata" color="textSecondary">
        {label.toUpperCase()}
      </Text>
      <Text variant="display">{value}</Text>
      {hint && (
        <Text variant="caption" color="textSecondary">
          {hint}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140, gap: Spacing.xs },
});
