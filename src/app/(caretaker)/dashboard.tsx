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
import { findCommunity, getRequestSummary, listRequests } from '@/services/api';

export default function CaretakerDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const communityId = user && user.role === 'caretaker' ? user.communityId : undefined;
  const community = findCommunity(communityId);

  const summary = useAsync(() => getRequestSummary({ communityId }), [communityId]);
  const requests = useAsync(() => listRequests({ communityId }), [communityId]);

  return (
    <Screen
      title={community?.name ?? 'My community'}
      subtitle="Community operations overview"
      headerRight={<SignOutButton />}
    >
      {summary.loading || !summary.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <StatusProgressBar summary={summary.data} />
      )}

      <Text variant="heading" style={styles.sectionTitle}>
        Recent requests
      </Text>

      {requests.loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : !requests.data || requests.data.length === 0 ? (
        <EmptyState title="No requests yet" message="Raise a request from the Requests tab." />
      ) : (
        requests.data
          .slice(0, 6)
          .map((request) => (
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
