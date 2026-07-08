import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { EmptyState, RequestCard, Screen } from '@/components';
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

  return (
    <Screen title="All tasks" subtitle="Everything assigned to you">
      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : data.length === 0 ? (
        <EmptyState title="No tasks yet" message="Assigned jobs will appear here." />
      ) : (
        data.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            showCommunity
            onPress={() => router.push(`/request/${request.id}` as never)}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: Spacing.xxl },
});
