import { useRouter } from 'expo-router';

import { EmptyState, NewRequestForm, Screen } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { findCommunity } from '@/services/api';

export default function ResidentNewRequest() {
  const { user } = useAuth();
  const router = useRouter();
  const resident = user && user.role === 'resident' ? user : undefined;
  const community = findCommunity(resident?.communityId);

  return (
    <Screen title="New request" subtitle="Pick a service from your AMC catalog">
      {resident ? (
        <NewRequestForm
          communityId={resident.communityId}
          raisedById={resident.id}
          raisedByRole="resident"
          flatNumber={resident.flatNumber}
          allowedServiceIds={community?.amcServiceIds}
          onCreated={() => router.replace('/(resident)/requests' as never)}
        />
      ) : (
        <EmptyState title="Not available" message="Resident profile missing." />
      )}
    </Screen>
  );
}
