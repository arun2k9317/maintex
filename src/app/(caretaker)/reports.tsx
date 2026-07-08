import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Card, Screen, StatCard, Text } from '@/components';
import { Spacing, StatusLabels } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { findService, listRequests } from '@/services/api';
import type { RequestStatus } from '@/types';

const STATUSES: RequestStatus[] = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'];

export default function CaretakerReports() {
  const { user } = useAuth();
  const communityId = user && user.role === 'caretaker' ? user.communityId : undefined;

  const { data, loading } = useAsync(() => listRequests({ communityId }), [communityId]);
  const rows = data ?? [];

  const byService = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.serviceId] = (acc[r.serviceId] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <Screen title="Reports" subtitle="Consolidated community report">
      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <>
          <View style={styles.grid}>
            {STATUSES.map((status) => (
              <StatCard
                key={status}
                label={StatusLabels[status]}
                value={rows.filter((r) => r.status === status).length}
              />
            ))}
          </View>

          <Text variant="heading" style={styles.sectionTitle}>
            Requests by service
          </Text>
          {Object.entries(byService).map(([serviceId, count]) => (
            <Card key={serviceId}>
              <View style={styles.row}>
                <Text variant="body">{findService(serviceId)?.name ?? serviceId}</Text>
                <Text variant="heading">{count}</Text>
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  sectionTitle: { marginTop: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  loader: { paddingVertical: Spacing.xxl },
});
