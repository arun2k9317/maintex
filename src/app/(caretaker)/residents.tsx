import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, Text, TextField } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { listResidents } from '@/services/api';

export default function CaretakerResidents() {
  const { user } = useAuth();
  const communityId = user && user.role === 'caretaker' ? user.communityId : undefined;

  const { data, loading } = useAsync(() => listResidents(communityId), [communityId]);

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
        data.map((resident) => (
          <Card key={resident.id}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="heading">{resident.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {resident.email}
                </Text>
              </View>
              {resident.role === 'resident' && (
                <Badge
                  label={resident.ownership === 'owner' ? 'Owner' : 'Tenant'}
                  tone="muted"
                />
              )}
            </View>
            {resident.role === 'resident' && (
              <Text variant="caption" color="textSecondary">
                Flat {resident.flatNumber} · {resident.phone}
              </Text>
            )}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  loader: { paddingVertical: Spacing.xxl },
});
