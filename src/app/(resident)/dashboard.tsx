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
import { findCommunity, listRequests } from '@/services/api';

export default function ResidentDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const resident = user && user.role === 'resident' ? user : undefined;
  const community = findCommunity(resident?.communityId);

  const { data, loading } = useAsync(
    () => listRequests({ raisedById: resident?.id }),
    [resident?.id],
  );
  const rows = data ?? [];
  const active = rows.filter((r) => r.status !== 'completed' && r.status !== 'cancelled');

  return (
    <Screen
      title={`Hi, ${resident?.name.split(' ')[0] ?? 'there'}`}
      subtitle={resident ? `${community?.name ?? ''} · Flat ${resident.flatNumber}` : undefined}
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
        Active requests
      </Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : active.length === 0 ? (
        <EmptyState title="Nothing active" message="Raise a request from the New tab." />
      ) : (
        active.map((request) => (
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
