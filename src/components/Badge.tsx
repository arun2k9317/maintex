import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, StatusLabels, PriorityLabels } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RequestPriority, RequestStatus } from '@/types';

import { Text } from './Text';

type Tone = 'solid' | 'muted' | 'outline' | 'accent' | 'coral' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  label: string;
  tone?: Tone;
}

/** Small pill label with Royal Plum semantic tones. */
export function Badge({ label, tone = 'muted' }: BadgeProps) {
  const { colors } = useTheme();

  const styleByTone = {
    solid: {
      bg: colors.primary,
      border: colors.primary,
      text: colors.onPrimary,
    },
    muted: {
      bg: colors.surfaceSecondary,
      border: colors.border,
      text: colors.text,
    },
    outline: {
      bg: 'transparent',
      border: colors.borderStrong,
      text: colors.text,
    },
    accent: {
      bg: colors.accentMuted,
      border: colors.accent,
      text: colors.accentMutedText,
    },
    coral: {
      bg: colors.accentSecondaryMuted,
      border: colors.accentSecondary,
      text: colors.text,
    },
    success: {
      bg: colors.statusSuccessBg,
      border: colors.statusSuccess,
      text: colors.statusSuccess,
    },
    warning: {
      bg: colors.statusWarningBg,
      border: colors.statusWarning,
      text: colors.statusWarning,
    },
    danger: {
      bg: colors.statusDangerBg,
      border: colors.statusDanger,
      text: colors.statusDanger,
    },
    info: {
      bg: colors.statusInfoBg,
      border: colors.statusInfo,
      text: colors.statusInfo,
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
      <Text variant="caption" style={{ color: styleByTone.text, fontWeight: '500' }}>
        {label}
      </Text>
    </View>
  );
}

const STATUS_TONE: Record<RequestStatus, Tone> = {
  pending: 'outline',
  assigned: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'muted',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <Badge label={StatusLabels[status]} tone={STATUS_TONE[status]} />;
}

export function PriorityBadge({ priority }: { priority: RequestPriority }) {
  const tone: Tone = priority === 'high' ? 'danger' : priority === 'medium' ? 'warning' : 'outline';
  return <Badge label={PriorityLabels[priority]} tone={tone} />;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingVertical: Spacing.xs / 2,
    paddingHorizontal: Spacing.sm,
  },
});