import { useRouter } from 'expo-router';

import { EmptyState, NewRequestForm, Screen } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { findCommunity } from '@/services/api';

export default function ResidentNewRequest() {
  const { user } = useAuth();
  const router = useRouter();

  const isResident = user?.role === 'resident';
  const isPublic = user?.role === 'public';

  const resident = isResident ? (user as any) : undefined;
  const publicUser = isPublic ? (user as any) : undefined;
  const community = resident ? findCommunity(resident.communityId) : undefined;

  return (
    <Screen
      title="New request"
      subtitle={isPublic ? 'Book a one-time service' : 'Pick a service from your AMC catalog'}
    >
      {isResident && resident ? (
        <NewRequestForm
          communityId={resident.communityId}
          raisedById={resident.id}
          raisedByRole="resident"
          flatNumber={resident.flatNumber}
          allowedServiceIds={community?.amcServiceIds}
          onCreated={() => router.replace('/(resident)/requests' as never)}
        />
      ) : isPublic && publicUser ? (
        <NewRequestForm
          raisedById={publicUser.id}
          raisedByRole="public"
          initialAddress={publicUser.address}
          onCreated={() => router.replace('/(resident)/requests' as never)}
        />
      ) : (
        <EmptyState title="Not available" message="User profile missing." />
      )}
    </Screen>
  );
}
