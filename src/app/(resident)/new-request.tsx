import { useRouter } from 'expo-router';

import { EmptyState, NewRequestForm, Screen } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { findProperty } from '@/services/api';

export default function ResidentNewRequest() {
  const { user } = useAuth();
  const router = useRouter();

  const isResident = user?.role === 'resident';
  const isPublic = user?.role === 'public';

  const resident = isResident ? (user as any) : undefined;
  const publicUser = isPublic ? (user as any) : undefined;
  const property = resident ? findProperty(resident.propertyId) : undefined;

  return (
    <Screen
      title="New request"
      subtitle={isPublic ? 'Book a one-time service' : 'Pick a service from your AMC catalog'}
    >
      {isResident && resident ? (
        <NewRequestForm
          propertyId={resident.propertyId}
          raisedById={resident.id}
          raisedByRole="resident"
          unitNumber={resident.unitNumber}
          allowedServiceIds={property?.amcServiceIds}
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
