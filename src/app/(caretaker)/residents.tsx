import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, Text, TextField, AmcTracker } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listOccupants, getAmcUsageForUnit } from '@/services/api';

function OccupantAmcSection({ propertyId, unitNumber }: { propertyId: string; unitNumber: string }) {
  const { colors } = useTheme();
  const amcUsage = useAsync(() => getAmcUsageForUnit(propertyId, unitNumber), [propertyId, unitNumber]);

  if (amcUsage.loading || !amcUsage.data) {
    return <ActivityIndicator style={{ marginVertical: Spacing.md }} />;
  }

  if (amcUsage.data.length === 0) {
    return (
      <View style={[styles.amcSection, { borderColor: colors.border }]}>
        <Text variant="caption" color="textSecondary">
          No AMC contract active for this unit.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.amcSection, { borderColor: colors.border }]}>
      <AmcTracker title="Unit AMC Usage Status" usageList={amcUsage.data} />
    </View>
  );
}

export default function CaretakerResidents() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const propertyId = user && user.role === 'caretaker' ? user.propertyId : undefined;

  const { data, loading } = useAsync(() => listOccupants(propertyId), [propertyId]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Local-only "create login" form to demonstrate the caretaker capability.
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');

  return (
    <Screen
      title="Occupants"
      subtitle="Property unit owners & tenants"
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
            Create an occupant login (demo only — not persisted).
          </Text>
          <TextField label="Occupant name" value={name} onChangeText={setName} placeholder="Full name" />
          <TextField label="Unit number" value={unit} onChangeText={setUnit} placeholder="e.g. A-101" />
          <Button
            label="Send invite"
            onPress={() => {
              setName('');
              setUnit('');
              setShowForm(false);
            }}
            fullWidth
          />
        </Card>
      )}

      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : data.length === 0 ? (
        <EmptyState title="No occupants yet" message="Add occupants to give them app access." />
      ) : (
        data.map((occupant) => {
          const isExpanded = expandedId === occupant.id;
          const isOccupantUser = occupant.role === 'resident';
          return (
            <Card
              key={occupant.id}
              onPress={isOccupantUser ? () => setExpandedId(isExpanded ? null : occupant.id) : undefined}
            >
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="heading">{occupant.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {occupant.email}
                  </Text>
                </View>
                {isOccupantUser && (
                  <Badge
                    label={occupant.ownership === 'owner' ? 'Owner' : 'Tenant'}
                    tone="muted"
                  />
                )}
              </View>
              {isOccupantUser && (
                <Text variant="caption" color="textSecondary">
                  Unit {occupant.unitNumber} · {occupant.phone} · Tap to view AMC usage
                </Text>
              )}
              {isOccupantUser && isExpanded && (
                <OccupantAmcSection
                  propertyId={occupant.propertyId}
                  unitNumber={occupant.unitNumber}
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
