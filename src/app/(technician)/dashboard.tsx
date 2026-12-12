import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Card,
  ConfirmationModal,
  EmptyState,
  RequestCard,
  Screen,
  SignOutButton,
  StatusProgressBar,
  Text,
} from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listRequests, updateStaffAvailability } from '@/services/api';

export default function TechnicianDashboard() {
  const { user, reloadProfile } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [available, setAvailable] = useState<boolean>(
    (user as any)?.available ?? true
  );
  const [updating, setUpdating] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [targetValue, setTargetValue] = useState(false);

  const { data, loading, reload } = useAsync(
    () => listRequests({ assignedTechnicianId: user?.id }),
    [user?.id],
  );
  const rows = data ?? [];
  const todo = rows.filter((r) => r.status === 'assigned' || r.status === 'in_progress');
  const todoAmc = todo.filter((r) => !!r.propertyId);
  const todoPublic = todo.filter((r) => !r.propertyId);

  const requestToggle = (newValue: boolean) => {
    setTargetValue(newValue);
    setShowConfirm(true);
  };

  const confirmToggle = async () => {
    if (!user?.id || updating) return;
    setUpdating(true);
    try {
      await updateStaffAvailability(user.id, targetValue, user.id);
      setAvailable(targetValue);
      if (reloadProfile) reloadProfile();
    } catch (err) {
      console.error('Availability update failed:', err);
    } finally {
      setUpdating(false);
      setShowConfirm(false);
    }
  };

  return (
    <Screen
      showBrand
      title={`Hi, ${user?.name.split(' ')[0] ?? 'there'}`}
      subtitle="Your tasks for today"
      headerRight={<SignOutButton />}
      onRefresh={reload}
      refreshing={loading}
    >
      {/* ── Availability Banner Switch ────────────────────────── */}
      <Card style={styles.availabilityCard}>
        <View style={styles.statusRow}>
          <Ionicons
            name={available ? 'checkmark-circle' : 'moon-outline'}
            size={24}
            color={available ? colors.statusSuccess : colors.statusDanger}
          />
          <View style={styles.flex}>
            <Text variant="label" style={{ fontSize: 16 }}>
              {available ? 'Status: On-Duty (Present)' : 'Status: Off-Duty (Absent)'}
            </Text>
            <Text variant="caption" color="textSecondary">
              {available
                ? 'You are active and available for new job assignments.'
                : 'You are off-duty. Turn on when ready for duty.'}
            </Text>
          </View>
          {updating ? (
            <ActivityIndicator size="small" color={colors.tint} />
          ) : (
            <Switch
              value={available}
              onValueChange={requestToggle}
              trackColor={{ false: colors.border, true: colors.statusSuccess + '80' }}
              thumbColor={available ? colors.statusSuccess : colors.textSecondary}
            />
          )}
        </View>
      </Card>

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

      <Text variant="heading" style={styles.sectionTitle}>
        Pending AMC Property Jobs ({todoAmc.length})
      </Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : todoAmc.length === 0 ? (
        <EmptyState title="No AMC tasks" message="No property tasks assigned." />
      ) : (
        todoAmc.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            showProperty
            onPress={() => router.push(`/request/${request.id}` as never)}
          />
        ))
      )}

      <Text variant="heading" style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>
        Pending General Public Jobs ({todoPublic.length})
      </Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : todoPublic.length === 0 ? (
        <EmptyState title="No public tasks" message="No one-time tasks assigned." />
      ) : (
        todoPublic.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            onPress={() => router.push(`/request/${request.id}` as never)}
          />
        ))
      )}

      {/* ── Reusable Confirmation Modal ───────────────────────── */}
      <ConfirmationModal
        visible={showConfirm}
        title={targetValue ? 'Confirm Present Status' : 'Confirm Off-Duty Status'}
        message={`Are you sure you want to change your work availability to ${
          targetValue ? 'On-Duty (Present)' : 'Off-Duty (Absent)'
        }?`}
        variant={targetValue ? 'success' : 'danger'}
        confirmLabel={targetValue ? 'Mark Present' : 'Mark Off-Duty'}
        subtitleBadge={user?.name}
        notice="Your availability status will be logged in the system."
        loading={updating}
        onConfirm={confirmToggle}
        onCancel={() => setShowConfirm(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  availabilityCard: { padding: Spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  sectionTitle: { marginTop: Spacing.lg },
  loader: { paddingVertical: Spacing.xxl },
});
