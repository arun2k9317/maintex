import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import {
  EmptyState,
  RequestCard,
  Screen,
  SignOutButton,
  StatusDonut,
  StaffAttendanceCard,
  Text,
} from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { getRequestSummary, listRequests, listStaff } from '@/services/api';

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const summary = useAsync(() => getRequestSummary(), []);
  const requests = useAsync(() => listRequests(), []);
  const staff = useAsync(() => listStaff(), []);

  const pending = requests.data?.filter((r) => r.status === 'pending') ?? [];

  return (
    <Screen
      title={`Hi, ${user?.name.split(' ')[0] ?? 'Admin'}`}
      subtitle="All communities · live operations"
      headerRight={<SignOutButton />}
    >
      {summary.loading || !summary.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <>
          <StatusDonut summary={summary.data} />
          <StaffAttendanceCard staffList={staff.data} loading={staff.loading} />
        </>
      )}

      <Text variant="heading" style={styles.sectionTitle}>
        Pending assignment
      </Text>

      {requests.loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : pending.length === 0 ? (
        <EmptyState title="All caught up" message="No requests are waiting to be assigned." />
      ) : (
        pending.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            showCommunity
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
