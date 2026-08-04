import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Palette, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import { updateStaffAvailability } from '@/services/api';
import type { TechnicianUser } from '@/types';

import { Card } from './Card';
import { ConfirmationModal } from './ConfirmationModal';
import { Text } from './Text';

interface StaffAttendanceCardProps {
  staffList?: TechnicianUser[];
  loading?: boolean;
  onRefresh?: () => void;
}

export function StaffAttendanceCard({ staffList = [], loading, onRefresh }: StaffAttendanceCardProps) {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [showAll, setShowAll] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [pendingToggle, setPendingToggle] = useState<{
    memberId: string;
    staffName: string;
    targetValue: boolean;
  } | null>(null);

  const requestToggle = (memberId: string, staffName: string, currentVal: boolean) => {
    setPendingToggle({
      memberId,
      staffName,
      targetValue: !currentVal,
    });
  };

  const executeToggle = async () => {
    if (!pendingToggle) return;
    const { memberId, targetValue } = pendingToggle;
    setUpdatingId(memberId);
    try {
      await updateStaffAvailability(memberId, targetValue, currentUser?.id);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
      setPendingToggle(null);
    }
  };

  if (loading) {
    return (
      <Card style={styles.card}>
        <ActivityIndicator color={colors.tint} />
      </Card>
    );
  }

  const total = staffList.length;
  const present = staffList.filter((s) => s.available).length;
  const absent = total - present;
  const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;
  const visibleStaff = showAll ? staffList : staffList.slice(0, 4);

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
        {visibleStaff.map((member) => (
          <View
            key={member.id}
            style={[
              styles.staffRow,
              { borderBottomColor: colors.border },
            ]}
          >
            <Pressable
              style={styles.staffInfo}
              onPress={() => router.push(`/staff/${member.id}` as never)}
            >
              {member.avatarUrl ? (
                <Image source={{ uri: member.avatarUrl }} style={styles.avatarImg} />
              ) : (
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
                    {member.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.nameWrap}>
                <Text variant="label" numberOfLines={1}>{member.name}</Text>
                <Text variant="caption" color="textSecondary" numberOfLines={1}>
                  {member.skills && member.skills.length > 0 ? member.skills.join(', ') : (member.staffType || 'Technician')}
                </Text>
              </View>
            </Pressable>

            <View style={styles.statusIndicator}>
              <Pressable onPress={() => router.push(`/staff/${member.id}` as never)} style={styles.statusBadgeWrap}>
                <Text
                  variant="caption"
                  style={{
                    color: member.available ? colors.statusSuccess : colors.statusDanger,
                    fontWeight: '600',
                    fontSize: 12,
                  }}
                >
                  {member.available ? 'Present' : 'Off-duty'}
                </Text>
              </Pressable>
              {updatingId === member.id ? (
                <ActivityIndicator size="small" color={colors.tint} style={{ marginLeft: 4 }} />
              ) : (
                <Switch
                  value={member.available}
                  onValueChange={() => requestToggle(member.id, member.name, member.available)}
                  trackColor={{ false: colors.border, true: colors.statusSuccess + '80' }}
                  thumbColor={member.available ? colors.statusSuccess : colors.textSecondary}
                  style={styles.switchControl}
                />
              )}
            </View>
          </View>
        ))}
      </View>

      {total > 4 && (
        <Pressable
          onPress={() => setShowAll(!showAll)}
          style={styles.toggleBtn}
        >
          <Text variant="label" style={{ color: colors.tint, textAlign: 'center' }}>
            {showAll ? 'Show Less' : `View All Staff (${total})`}
          </Text>
        </Pressable>
      )}

      {/* ── Reusable Confirmation Modal ───────────────────────── */}
      {pendingToggle && (
        <ConfirmationModal
          visible={!!pendingToggle}
          title={pendingToggle.targetValue ? 'Confirm Present Status' : 'Confirm Off-Duty Status'}
          message={`Are you sure you want to change work availability status for ${pendingToggle.staffName} to ${
            pendingToggle.targetValue ? 'On-Duty (Present)' : 'Off-Duty (Absent)'
          }?`}
          variant={pendingToggle.targetValue ? 'success' : 'danger'}
          confirmLabel={pendingToggle.targetValue ? 'Mark Present' : 'Mark Off-Duty'}
          subtitleBadge={pendingToggle.staffName}
          notice="Admin Override: This availability update will be recorded in the staff attendance logs."
          loading={!!updatingId}
          onConfirm={executeToggle}
          onCancel={() => setPendingToggle(null)}
        />
      )}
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
    flex: 1,
    paddingRight: Spacing.xs,
  },
  nameWrap: {
    flex: 1,
    gap: 2,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statusBadgeWrap: {
    paddingHorizontal: Spacing.xs,
  },
  switchControl: {
    transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }],
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  toggleBtn: {
    paddingVertical: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

