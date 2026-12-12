import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  EmptyState,
  RequestCard,
  Screen,
  SignOutButton,
  StatusOverviewCard,
  StaffAttendanceCard,
  DailyWorkOverviewCard,
  Text,
  Badge,
  Card,
} from '@/components';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { formatDateTimeDDMMYYYY } from '@/utils/date';
import {
  getRequestSummary,
  listRequests,
  listStaff,
  findService,
  findProperty,
  findUser,
} from '@/services/api';
import { listDailyWorkUpdates } from '@/services/dailyWork';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const summary = useAsync(() => getRequestSummary(), []);
  const requests = useAsync(() => listRequests(), []);
  const staff = useAsync(() => listStaff(), []);
  const dailyWork = useAsync(() => listDailyWorkUpdates(), []);

  const [activeTab, setActiveTab] = useState<'pending' | 'planner'>('pending');

  const pending = requests.data?.filter((r) => r.status === 'pending') ?? [];
  const pendingAmc = pending.filter((r) => !!r.propertyId);
  const pendingPublic = pending.filter((r) => !r.propertyId);

  // AMC Planner categorization logic
  const activeRequests = requests.data ?? [];
  const amcPlannerRequests = activeRequests.filter(
    (r) => r.status !== 'completed' && r.status !== 'cancelled'
  );

  const plumbingPlanner = amcPlannerRequests.filter((r) => findService(r.serviceId)?.category === 'Plumbing');
  const electricalPlanner = amcPlannerRequests.filter((r) => findService(r.serviceId)?.category === 'Electrical');
  const hvacPlanner = amcPlannerRequests.filter((r) => findService(r.serviceId)?.category === 'AC');
  const cleaningPlanner = amcPlannerRequests.filter((r) => findService(r.serviceId)?.category === 'Cleaning');
  const pestPlanner = amcPlannerRequests.filter((r) => findService(r.serviceId)?.category === 'Pest Control');

  const plannerSections = [
    { title: 'Plumbing AMC Checks', icon: 'water-outline', color: colors.tint, list: plumbingPlanner },
    { title: 'Electrical AMC Checks', icon: 'flash-outline', color: colors.statusWarning, list: electricalPlanner },
    { title: 'HVAC / AC AMC Checks', icon: 'snow-outline', color: colors.statusInfo, list: hvacPlanner },
    { title: 'Deep Cleaning AMC', icon: 'brush-outline', color: colors.statusSuccess, list: cleaningPlanner },
    { title: 'Pest Control AMC', icon: 'bug-outline', color: colors.statusDanger, list: pestPlanner },
  ].filter((sec) => sec.list.length > 0);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Not Scheduled';
    return formatDateTimeDDMMYYYY(dateStr);
  };

  const handleRefresh = () => {
    summary.reload();
    requests.reload();
    staff.reload();
    dailyWork.reload();
  };

  const isRefreshing =
    summary.loading || requests.loading || staff.loading || dailyWork.loading;

  return (
    <Screen
      title={`Hi, ${user?.name.split(' ')[0] ?? 'Admin'}`}
      subtitle="All properties · live operations"
      headerRight={<SignOutButton />}
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
    >
      {summary.loading || !summary.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <>
          <StatusOverviewCard summary={summary.data} dailyWorkUpdates={dailyWork.data ?? []} />
          <DailyWorkOverviewCard
            updates={dailyWork.data}
            loading={dailyWork.loading && !dailyWork.data}
            onViewAll={() => router.push('/(admin)/daily-work' as never)}
            onViewReports={() => router.push('/(admin)/reports' as never)}
          />
          <StaffAttendanceCard staffList={staff.data} loading={staff.loading} onRefresh={handleRefresh} />
        </>
      )}

      {/* ── Segmented Control Tabs ────────────────────── */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surfaceElevated }]}>
        <Pressable
          onPress={() => setActiveTab('pending')}
          style={[
            styles.tabItem,
            activeTab === 'pending' && [styles.tabActive, { backgroundColor: colors.surface }],
          ]}
        >
          <Text
            variant="label"
            style={activeTab === 'pending' ? { color: colors.text } : { color: colors.textSecondary }}
          >
            Pending Assignment
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('planner')}
          style={[
            styles.tabItem,
            activeTab === 'planner' && [styles.tabActive, { backgroundColor: colors.surface }],
          ]}
        >
          <Text
            variant="label"
            style={activeTab === 'planner' ? { color: colors.text } : { color: colors.textSecondary }}
          >
            AMC Service Planner
          </Text>
        </Pressable>
      </View>

      {/* ── Tab Contents ─────────────────────────────── */}
      {activeTab === 'pending' ? (
        <>
          <View style={styles.sectionHeaderWrap}>
            <Ionicons name="business-outline" size={18} color={colors.textSecondary} />
            <Text variant="heading" style={styles.sectionTitleCompact}>
              Pending AMC Property Requests ({pendingAmc.length})
            </Text>
          </View>

          {requests.loading ? (
            <ActivityIndicator style={styles.loader} />
          ) : pendingAmc.length === 0 ? (
            <EmptyState title="No pending AMC requests" message="All property requests are assigned." />
          ) : (
            pendingAmc.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                showProperty
                onPress={() => router.push(`/request/${request.id}` as never)}
              />
            ))
          )}

          <View style={[styles.sectionHeaderWrap, { marginTop: Spacing.lg }]}>
            <Ionicons name="people-outline" size={18} color={colors.textSecondary} />
            <Text variant="heading" style={styles.sectionTitleCompact}>
              Pending General Public Requests ({pendingPublic.length})
            </Text>
          </View>

          {requests.loading ? (
            <ActivityIndicator style={styles.loader} />
          ) : pendingPublic.length === 0 ? (
            <EmptyState title="No pending public requests" message="All one-time public requests are assigned." />
          ) : (
            pendingPublic.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onPress={() => router.push(`/request/${request.id}` as never)}
              />
            ))
          )}
        </>
      ) : (
        <>
          <Text variant="heading" style={styles.sectionTitle}>
            Upcoming AMC Workload
          </Text>

          {requests.loading ? (
            <ActivityIndicator style={styles.loader} />
          ) : plannerSections.length === 0 ? (
            <EmptyState title="No active AMC services" message="All AMC scheduled services are completed." />
          ) : (
            plannerSections.map((section) => (
              <View key={section.title} style={styles.plannerSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name={section.icon as any} size={20} color={section.color} />
                  <Text variant="heading" style={{ fontSize: 16 }}>
                    {section.title} ({section.list.length})
                  </Text>
                </View>
                {section.list.map((req) => (
                  <Card
                    key={req.id}
                    onPress={() => router.push(`/request/${req.id}` as never)}
                    style={styles.plannerCard}
                  >
                    <View style={styles.plannerRow}>
                      <View style={styles.flex}>
                        <Text variant="body" style={{ fontWeight: '600' }}>
                          {req.ticketNo} · {findService(req.serviceId)?.name}
                        </Text>
                        <Text variant="caption" color="textSecondary">
                          {findProperty(req.propertyId)?.name} · {req.unitNumber ? `Unit ${req.unitNumber}` : 'Common space'}
                        </Text>
                      </View>
                      <Badge
                        label={req.status === 'pending' ? 'Unassigned' : req.status.replace('_', ' ')}
                        tone={req.status === 'pending' ? 'coral' : 'muted'}
                      />
                    </View>
                    <View style={[styles.plannerFooter, { borderTopColor: colors.border }]}>
                      <View style={styles.scheduleRow}>
                        <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} style={{ marginRight: 4 }} />
                        <Text variant="caption" color="textSecondary">
                          Sched: {formatDate(req.scheduledFor)}
                        </Text>
                      </View>
                      {req.assignedTechnicianId && (
                        <View style={styles.techRow}>
                          <Ionicons name="person-outline" size={14} color={colors.textSecondary} style={{ marginRight: 4 }} />
                          <Text variant="caption" color="textSecondary">
                            {findUser(req.assignedTechnicianId)?.name}
                          </Text>
                        </View>
                      )}
                    </View>
                  </Card>
                ))}
              </View>
            ))
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { marginTop: Spacing.sm, marginBottom: Spacing.sm },
  loader: { paddingVertical: Spacing.xxl },
  tabContainer: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  tabItem: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  tabActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  plannerSection: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  plannerCard: {
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  plannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  plannerFooter: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  techRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  sectionTitleCompact: {
    fontSize: 15,
    fontWeight: '600',
  },
});
