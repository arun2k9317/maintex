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
import { findProperty, listRequests } from '@/services/api';

export default function CaretakerRequests() {
  const { user } = useAuth();
  const router = useRouter();
  const propertyId = user && user.role === 'caretaker' ? user.propertyId : undefined;
  const property = findProperty(propertyId);

  const { data, loading, reload } = useAsync(
    () => listRequests({ propertyId }),
    [propertyId],
  );
  const [showForm, setShowForm] = useState(false);

  return (
    <Screen
      title="Requests"
      subtitle="Raise & track property requests"
      headerRight={
        <Button
          label={showForm ? 'Close' : 'New'}
          size="sm"
          variant="secondary"
          onPress={() => setShowForm((s) => !s)}
        />
      }
    >
      {showForm && propertyId && user && (
        <NewRequestForm
          propertyId={propertyId}
          raisedById={user.id}
          raisedByRole="caretaker"
          allowedServiceIds={property?.amcServiceIds}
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
