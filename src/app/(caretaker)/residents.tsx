import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, Text, TextField, AmcTracker } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listResidents, getAmcUsageForFlat } from '@/services/api';

function ResidentAmcSection({ communityId, flatNumber }: { communityId: string; flatNumber: string }) {
  const { colors } = useTheme();
  const amcUsage = useAsync(() => getAmcUsageForFlat(communityId, flatNumber), [communityId, flatNumber]);

  if (amcUsage.loading || !amcUsage.data) {
    return <ActivityIndicator style={{ marginVertical: Spacing.md }} />;
  }

  if (amcUsage.data.length === 0) {
    return (
      <View style={[styles.amcSection, { borderColor: colors.border }]}>
        <Text variant="caption" color="textSecondary">
          No AMC contract active for this flat.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.amcSection, { borderColor: colors.border }]}>
      <AmcTracker title="Flat AMC Usage Status" usageList={amcUsage.data} />
    </View>
  );
}

export default function CaretakerResidents() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const communityId = user && user.role === 'caretaker' ? user.communityId : undefined;

  const { data, loading } = useAsync(() => listResidents(communityId), [communityId]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Local-only "create login" form to demonstrate the caretaker capability.
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [flat, setFlat] = useState('');

  return (
    <Screen
      title="Residents"
      subtitle="Flat owners & tenants"
      headerRight={
        <Button
          label={showForm ? 'Close' : 'Add'}
          size="sm"
          variant="secondary"
          onPress={() => setShowForm((s) => !s)}
        />
      }
    >
      {showForm && (
        <Card style={styles.form}>
          <Text variant="caption" color="textSecondary">
            Create a resident login (demo only — not persisted).
          </Text>
          <TextField label="Resident name" value={name} onChangeText={setName} placeholder="Full name" />
          <TextField label="Flat number" value={flat} onChangeText={setFlat} placeholder="e.g. A-101" />
          <Button
            label="Send invite"
            onPress={() => {
              setName('');
              setFlat('');
              setShowForm(false);
            }}
            fullWidth
          />
        </Card>
      )}

      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : data.length === 0 ? (
        <EmptyState title="No residents yet" message="Add residents to give them app access." />
      ) : (
        data.map((resident) => {
          const isExpanded = expandedId === resident.id;
          const isResidentUser = resident.role === 'resident';
          return (
            <Card
              key={resident.id}
              onPress={isResidentUser ? () => setExpandedId(isExpanded ? null : resident.id) : undefined}
            >
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="heading">{resident.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {resident.email}
                  </Text>
                </View>
                {isResidentUser && (
                  <Badge
                    label={resident.ownership === 'owner' ? 'Owner' : 'Tenant'}
                    tone="muted"
                  />
                )}
              </View>
              {isResidentUser && (
                <Text variant="caption" color="textSecondary">
                  Flat {resident.flatNumber} · {resident.phone} · Tap to view AMC usage
                </Text>
              )}
              {isResidentUser && isExpanded && (
                <ResidentAmcSection
                  communityId={resident.communityId}
                  flatNumber={resident.flatNumber}
                />
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  loader: { paddingVertical: Spacing.xxl },
  amcSection: {
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
  },
});
