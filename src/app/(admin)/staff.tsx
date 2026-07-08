import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Badge, Card, EmptyState, Screen, Text } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { listRequests, listStaff } from '@/services/api';

export default function AdminStaff() {
  const staff = useAsync(() => listStaff(), []);
  const requests = useAsync(() => listRequests(), []);

  const activeJobsFor = (technicianId: string) =>
    (requests.data ?? []).filter(
      (r) =>
        r.assignedTechnicianId === technicianId &&
        (r.status === 'assigned' || r.status === 'in_progress'),
    ).length;

  return (
    <Screen title="Staff" subtitle="Technicians & helpers">
      {staff.loading || !staff.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : staff.data.length === 0 ? (
        <EmptyState title="No staff yet" message="Add technicians to start assigning work." />
      ) : (
        staff.data.map((member) => (
          <Card key={member.id}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="heading">{member.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {member.staffType === 'technician' ? 'Technician' : 'Helper'} · {member.phone}
                </Text>
              </View>
              <Badge
                label={member.available ? 'Available' : 'Busy'}
                tone={member.available ? 'solid' : 'outline'}
              />
            </View>
            <View style={styles.chips}>
              {member.skills.map((skill) => (
                <Badge key={skill} label={skill} tone="muted" />
              ))}
            </View>
            <Text variant="caption" color="textSecondary">
              {activeJobsFor(member.id)} active job(s)
            </Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
  loader: { paddingVertical: Spacing.xxl },
});
