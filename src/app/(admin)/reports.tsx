import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Card, Screen, StatCard, Text } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { listProperties, listRequests } from '@/services/api';

export default function AdminReports() {
  const requests = useAsync(() => listRequests(), []);
  const properties = useAsync(() => listProperties(), []);

  const rows = requests.data ?? [];
  const completed = rows.filter((r) => r.status === 'completed').length;
  const completionRate = rows.length ? Math.round((completed / rows.length) * 100) : 0;

  return (
    <Screen title="Reports" subtitle="Monthly service summary">
      {requests.loading || !requests.data || !properties.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <>
          <View style={styles.grid}>
            <StatCard label="Requests" value={rows.length} hint="this period" />
            <StatCard label="Completed" value={completed} hint={`${completionRate}% closed`} />
          </View>

          <Text variant="heading" style={styles.sectionTitle}>
            By property
          </Text>
          {properties.data.map((property) => {
            const propertyRows = rows.filter((r) => r.propertyId === property.id);
            const done = propertyRows.filter((r) => r.status === 'completed').length;
            const open = propertyRows.length - done;
            return (
              <Card key={property.id}>
                <Text variant="heading">{property.name}</Text>
                <View style={styles.statRow}>
                  <Text variant="caption" color="textSecondary">
                    {propertyRows.length} total
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {open} open
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {done} completed
                  </Text>
                </View>
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  sectionTitle: { marginTop: Spacing.lg },
  statRow: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.xs },
  loader: { paddingVertical: Spacing.xxl },
});
