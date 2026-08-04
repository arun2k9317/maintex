import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';

import { Badge, Card, EmptyState, Screen, Text } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listRequests, listStaff, updateStaffAvailability } from '@/services/api';

export default function AdminStaff() {
  const staff = useAsync(() => listStaff(), []);
  const requests = useAsync(() => listRequests(), []);
  const router = useRouter();
  const { colors } = useTheme();
  const { user: currentUser } = useAuth();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleToggle = async (memberId: string, currentVal: boolean) => {
    setUpdatingId(memberId);
    try {
      await updateStaffAvailability(memberId, !currentVal, currentUser?.id);
      staff.reload();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const activeJobsFor = (technicianId: string) =>
    (requests.data ?? []).filter(
      (r) =>
        r.assignedTechnicianId === technicianId &&
        (r.status === 'assigned' || r.status === 'in_progress'),
    ).length;

  return (
    <Screen
      title="Staff"
      subtitle="Technicians & helpers"
      onRefresh={() => {
        staff.reload();
        requests.reload();
      }}
      refreshing={staff.loading || requests.loading}
    >
      {staff.loading || !staff.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : staff.data.length === 0 ? (
        <EmptyState title="No staff yet" message="Add technicians to start assigning work." />
      ) : (
        staff.data.map((member) => (
          <Card
            key={member.id}
            onPress={() => router.push(`/staff/${member.id}` as never)}
          >
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="heading">{member.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {member.staffType === 'technician' ? 'Technician' : 'Helper'} · {member.phone}
                </Text>
              </View>
              <View style={styles.switchWrap}>
                <Switch
                  value={member.available}
                  onValueChange={() => handleToggle(member.id, member.available)}
                  trackColor={{ false: colors.border, true: colors.statusSuccess + '80' }}
                  thumbColor={member.available ? colors.statusSuccess : colors.textSecondary}
                />
                <Badge
                  label={member.available ? 'Present' : 'Off-Duty'}
                  tone={member.available ? 'solid' : 'outline'}
                />
              </View>
            </View>
            <View style={styles.chips}>
              {member.skills.map((skill) => (
                <Badge key={skill} label={skill} tone="muted" />
              ))}
            </View>
            <Text variant="caption" color="textSecondary" style={{ marginTop: Spacing.xs }}>
              {activeJobsFor(member.id)} active job(s) · Tap to view attendance history
            </Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
  loader: { paddingVertical: Spacing.xxl },
});
