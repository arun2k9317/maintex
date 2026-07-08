import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { EmptyState, RequestCard, Screen, Text } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { listRequests } from '@/services/api';

export default function TechnicianTasks() {
  const { user } = useAuth();
  const router = useRouter();

  const { data, loading } = useAsync(
    () => listRequests({ assignedTechnicianId: user?.id }),
    [user?.id],
  );

  const rows = data ?? [];
  const amcTasks = rows.filter((r) => !!r.communityId);
  const publicTasks = rows.filter((r) => !r.communityId);

  return (
    <Screen title="All tasks" subtitle="Everything assigned to you">
      <Text variant="heading" style={styles.sectionTitle}>
        AMC Community Jobs ({amcTasks.length})
      </Text>
      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : amcTasks.length === 0 ? (
        <EmptyState title="No AMC tasks" message="Assigned community jobs will appear here." />
      ) : (
        amcTasks.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            showCommunity
            onPress={() => router.push(`/request/${request.id}` as never)}
          />
        ))
      )}

      <Text variant="heading" style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>
        General Public Jobs ({publicTasks.length})
      </Text>
      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : publicTasks.length === 0 ? (
        <EmptyState title="No public tasks" message="Assigned one-time jobs will appear here." />
      ) : (
        publicTasks.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            onPress={() => router.push(`/request/${request.id}` as never)}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: Spacing.xxl },
  sectionTitle: { marginTop: Spacing.sm, marginBottom: Spacing.sm },
});
