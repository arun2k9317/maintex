import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Palette, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { TechnicianUser } from '@/types';

import { Card } from './Card';
import { Text } from './Text';

interface StaffAttendanceCardProps {
  staffList?: TechnicianUser[];
  loading?: boolean;
}

export function StaffAttendanceCard({ staffList = [], loading }: StaffAttendanceCardProps) {
  const { colors, isDark } = useTheme();

  if (loading) {
    return (
      <Card style={styles.card}>
        <ActivityIndicator color={colors.accent} />
      </Card>
    );
  }

  const total = staffList.length;
  const present = staffList.filter((s) => s.available).length;
  const absent = total - present;
  const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Ionicons name="people-outline" size={20} color={colors.text} />
          <Text variant="heading">Staff Attendance</Text>
        </View>
        <View
          style={[
            styles.rateBadge,
            {
              backgroundColor: attendanceRate > 70 ? colors.statusSuccess + '20' : colors.statusWarning + '20',
              borderColor: attendanceRate > 70 ? colors.statusSuccess : colors.statusWarning,
            },
          ]}
        >
          <Text
            variant="label"
            style={{
              color: attendanceRate > 70 ? colors.statusSuccess : colors.statusWarning,
            }}
          >
            {attendanceRate}% Present
          </Text>
        </View>
      </View>

      {/* ── Stats grid ────────────────────────────────────────── */}
      <View style={styles.statsGrid}>
        <View style={[styles.statItem, { backgroundColor: colors.backgroundMuted }]}>
          <Text variant="caption" color="textSecondary">
            ON DUTY
          </Text>
          <View style={styles.statRow}>
            <Ionicons name="checkmark-circle" size={18} color={colors.statusSuccess} />
            <Text variant="display" style={{ fontSize: 24, lineHeight: 28 }}>
              {present}
            </Text>
          </View>
        </View>

        <View style={[styles.statItem, { backgroundColor: colors.backgroundMuted }]}>
          <Text variant="caption" color="textSecondary">
            OFF DUTY
          </Text>
          <View style={styles.statRow}>
            <Ionicons name="close-circle" size={18} color={colors.statusDanger} />
            <Text variant="display" style={{ fontSize: 24, lineHeight: 28 }}>
              {absent}
            </Text>
          </View>
        </View>

        <View style={[styles.statItem, { backgroundColor: colors.backgroundMuted }]}>
          <Text variant="caption" color="textSecondary">
            TOTAL STAFF
          </Text>
          <View style={styles.statRow}>
            <Ionicons name="apps" size={18} color={colors.textSecondary} />
            <Text variant="display" style={{ fontSize: 24, lineHeight: 28 }}>
              {total}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Mini attendance list / details ─────────────────────── */}
      <View style={styles.staffList}>
        {staffList.slice(0, 4).map((member) => (
          <View
            key={member.id}
            style={[
              styles.staffRow,
              { borderBottomColor: colors.border },
            ]}
          >
            <View style={styles.staffInfo}>
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text variant="label" color="textSecondary" style={{ fontSize: 11 }}>
                  {member.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text variant="label">{member.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {member.skills.join(', ')}
                </Text>
              </View>
            </View>

            <View style={styles.statusIndicator}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: member.available ? colors.statusSuccess : colors.statusDanger,
                  },
                ]}
              />
              <Text
                variant="caption"
                style={{
                  color: member.available ? colors.statusSuccess : colors.statusDanger,
                  fontWeight: '600',
                }}
              >
                {member.available ? 'Active' : 'Off-duty'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rateBadge: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xs / 2,
    paddingHorizontal: Spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statItem: {
    flex: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  staffList: {
    marginTop: Spacing.xs,
  },
  staffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  staffInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
