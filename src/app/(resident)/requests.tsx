import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { EmptyState, RequestCard, Screen } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { listRequests } from '@/services/api';

export default function ResidentRequests() {
  const { user } = useAuth();
  const router = useRouter();
  const resident = user && user.role === 'resident' ? user : undefined;

  const { data, loading } = useAsync(
    () => listRequests({ raisedById: resident?.id }),
    [resident?.id],
  );

  return (
    <Screen title="My requests" subtitle="Track every ticket you raised">
      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : data.length === 0 ? (
        <EmptyState title="No requests yet" message="Raise your first request from the New tab." />
      ) : (
        data.map((request) => (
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
});
