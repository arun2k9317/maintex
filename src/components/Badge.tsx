import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, StatusLabels, PriorityLabels } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RequestPriority, RequestStatus } from '@/types';

import { Text } from './Text';

type Tone = 'solid' | 'muted' | 'outline' | 'accent' | 'coral';

interface BadgeProps {
  label: string;
  tone?: Tone;
}

/** Small pill label. Supports accent & coral tones for a colourful UI. */
export function Badge({ label, tone = 'muted' }: BadgeProps) {
  const { colors } = useTheme();

  const styleByTone = {
    solid: {
      bg: colors.accent,
      border: colors.accent,
      text: colors.accentText,
    },
    muted: {
      bg: colors.surfaceElevated,
      border: colors.border,
      text: colors.textSecondary,
    },
    outline: {
      bg: 'transparent',
      border: colors.borderStrong,
      text: colors.textSecondary,
    },
    accent: {
      bg: colors.accentMuted,
      border: colors.accent,
      text: colors.accent,
    },
    coral: {
      bg: colors.accentSecondaryMuted,
      border: colors.accentSecondary,
      text: colors.accentSecondary,
    },
  }[tone];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: styleByTone.bg,
          borderColor: styleByTone.border,
        },
      ]}
    >
      <Text
        variant="caption"
        style={{ color: styleByTone.text }}
      >
        {label}
      </Text>
    </View>
  );
}

const STATUS_TONE: Record<RequestStatus, Tone> = {
  pending: 'outline',
  assigned: 'accent',
  in_progress: 'coral',
  completed: 'solid',
  cancelled: 'outline',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <Badge label={StatusLabels[status]} tone={STATUS_TONE[status]} />;
}

export function PriorityBadge({ priority }: { priority: RequestPriority }) {
  const tone: Tone = priority === 'high' ? 'coral' : priority === 'medium' ? 'accent' : 'outline';
  return <Badge label={PriorityLabels[priority]} tone={tone} />;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xs / 2,
    paddingHorizontal: Spacing.sm,
  },
});
