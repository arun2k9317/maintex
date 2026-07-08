import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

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
import { useTheme } from '@/hooks/use-theme';
import { findCommunity, getRequestSummary, listRequests, getAmcUsageForCommunity } from '@/services/api';

export default function CaretakerDashboard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const communityId = user && user.role === 'caretaker' ? user.communityId : undefined;
  const community = findCommunity(communityId);

  const summary = useAsync(() => getRequestSummary({ communityId }), [communityId]);
  const requests = useAsync(() => listRequests({ communityId }), [communityId]);
  const amcUsage = useAsync(() => getAmcUsageForCommunity(communityId ?? ''), [communityId]);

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

      {/* ── Community AMC Tracking Card ─────────────── */}
      {!amcUsage.loading && amcUsage.data && amcUsage.data.flatUsageSummary.length > 0 && (
        <Card style={styles.amcCard}>
          <Text variant="heading" style={{ fontSize: 16 }}>AMC Contract Consumption</Text>
          <AmcTracker title="Overall Flat-Level Quotas" usageList={amcUsage.data.flatUsageSummary} />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <AmcTracker title="Common Space Quotas" usageList={amcUsage.data.commonUsage} />
        </Card>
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
  amcCard: { marginTop: Spacing.lg, gap: Spacing.md },
  separator: { height: 1, marginVertical: Spacing.xs },
});
