import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import {
  EmptyState,
  RequestCard,
  Screen,
  SignOutButton,
  StatusProgressBar,
  Text,
} from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { listRequests } from '@/services/api';

export default function TechnicianDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const { data, loading } = useAsync(
    () => listRequests({ assignedTechnicianId: user?.id }),
    [user?.id],
  );
  const rows = data ?? [];
  const todo = rows.filter((r) => r.status === 'assigned' || r.status === 'in_progress');
  const todoAmc = todo.filter((r) => !!r.communityId);
  const todoPublic = todo.filter((r) => !r.communityId);

  return (
    <Screen
      title={`Hi, ${user?.name.split(' ')[0] ?? 'there'}`}
      subtitle="Your tasks for today"
      headerRight={<SignOutButton />}
    >
      {rows.length > 0 && (
        <StatusProgressBar
          summary={{
            total: rows.length,
            pending: rows.filter((r) => r.status === 'pending').length,
            assigned: rows.filter((r) => r.status === 'assigned').length,
            inProgress: rows.filter((r) => r.status === 'in_progress').length,
            completed: rows.filter((r) => r.status === 'completed').length,
            cancelled: rows.filter((r) => r.status === 'cancelled').length,
          }}
        />
      )}

      <Text variant="heading" style={styles.sectionTitle}>
        Pending AMC Community Jobs ({todoAmc.length})
      </Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : todoAmc.length === 0 ? (
        <EmptyState title="No AMC tasks" message="No community tasks assigned." />
      ) : (
        todoAmc.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            showCommunity
            onPress={() => router.push(`/request/${request.id}` as never)}
          />
        ))
      )}

      <Text variant="heading" style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>
        Pending General Public Jobs ({todoPublic.length})
      </Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : todoPublic.length === 0 ? (
        <EmptyState title="No public tasks" message="No one-time tasks assigned." />
      ) : (
        todoPublic.map((request) => (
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
  sectionTitle: { marginTop: Spacing.lg },
  loader: { paddingVertical: Spacing.xxl },
});
