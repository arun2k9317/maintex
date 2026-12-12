import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import {
  EmptyState,
  RequestCard,
  Screen,
  SignOutButton,
  StatusProgressBar,
  Text,
  AmcTracker,
  Card,
} from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { findProperty, listRequests, getAmcUsageForUnit } from '@/services/api';
import { getPropertyLabels } from '@/constants/property-labels';

export default function ResidentDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  
  const isResident = user?.role === 'resident';
  const isPublic = user?.role === 'public';

  const resident = isResident ? (user as any) : undefined;
  const publicUser = isPublic ? (user as any) : undefined;
  const property = resident ? findProperty(resident.propertyId) : undefined;

  const { data, loading } = useAsync(
    () => listRequests({ raisedById: user?.id }),
    [user?.id],
  );
  const amcUsage = useAsync(
    () =>
      isResident && resident
        ? getAmcUsageForUnit(resident.propertyId, resident.unitNumber)
        : Promise.resolve([]),
    [user?.id],
  );
  const rows = data ?? [];
  const active = rows.filter((r) => r.status !== 'completed' && r.status !== 'cancelled');

  let subtitle = undefined;
  if (isResident && resident) {
    const labels = getPropertyLabels(property?.propertyType);
    subtitle = `${property?.name ?? ''} · ${labels.unit} ${resident.unitNumber}`;
  } else if (isPublic && publicUser) {
    subtitle = `One-time service customer · ${publicUser.address}`;
  }

  return (
    <Screen
      showBrand
      title={`Hi, ${user?.name.split(' ')[0] ?? 'there'}`}
      subtitle={subtitle}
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

      {/* ── Resident's Unit AMC Quotas ──────────────── */}
      {isResident && !amcUsage.loading && amcUsage.data && amcUsage.data.length > 0 && (
        <Card style={styles.amcCard}>
          <Text variant="heading" style={{ fontSize: 16 }}>My AMC Quotas</Text>
          <AmcTracker usageList={amcUsage.data} />
        </Card>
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
  amcCard: { marginTop: Spacing.lg, gap: Spacing.md },
});
