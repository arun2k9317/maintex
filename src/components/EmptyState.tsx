import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Text } from './Text';

interface EmptyStateProps {
  title: string;
  message?: string;
}

export function EmptyState({ title, message }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <Text variant="heading" color="textSecondary">
        {title}
      </Text>
      {message && (
        <Text variant="caption" color="textSecondary" style={styles.message}>
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.xs,
  },
  message: { textAlign: 'center', maxWidth: 260 },
});
