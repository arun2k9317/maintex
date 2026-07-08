import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import {
  Button,
  EmptyState,
  NewRequestForm,
  RequestCard,
  Screen,
} from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { findCommunity, listRequests } from '@/services/api';

export default function CaretakerRequests() {
  const { user } = useAuth();
  const router = useRouter();
  const communityId = user && user.role === 'caretaker' ? user.communityId : undefined;
  const community = findCommunity(communityId);

  const { data, loading, reload } = useAsync(
    () => listRequests({ communityId }),
    [communityId],
  );
  const [showForm, setShowForm] = useState(false);

  return (
    <Screen
      title="Requests"
      subtitle="Raise & track community requests"
      headerRight={
        <Button
          label={showForm ? 'Close' : 'New'}
          size="sm"
          variant="secondary"
          onPress={() => setShowForm((s) => !s)}
        />
      }
    >
      {showForm && communityId && user && (
        <NewRequestForm
          communityId={communityId}
          raisedById={user.id}
          raisedByRole="caretaker"
          allowedServiceIds={community?.amcServiceIds}
          onCreated={() => {
            setShowForm(false);
            reload();
          }}
        />
      )}

      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : data.length === 0 ? (
        <EmptyState title="No requests yet" message="Tap New to raise a request." />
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
