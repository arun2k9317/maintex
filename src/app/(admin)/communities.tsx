import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, Screen, Text, TextField } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import {
  createCommunity,
  findUser,
  listCommunities,
  listRequests,
} from '@/services/api';

export default function AdminCommunities() {
  const communities = useAsync(() => listCommunities(), []);
  const requests = useAsync(() => listRequests(), []);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [flats, setFlats] = useState('');
  const [saving, setSaving] = useState(false);

  const requestCount = (communityId: string) =>
    (requests.data ?? []).filter((r) => r.communityId === communityId).length;

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await createCommunity({
      name: name.trim(),
      address: '',
      city: city.trim(),
      totalFlats: Number(flats) || 0,
      caretakerId: null,
      amcServiceIds: [],
    });
    setSaving(false);
    setName('');
    setCity('');
    setFlats('');
    setShowForm(false);
    communities.reload();
  };

  return (
    <Screen
      title="Communities"
      subtitle="Associations & caretakers"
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
          <TextField label="Community name" value={name} onChangeText={setName} placeholder="e.g. Sunrise Towers" />
          <TextField label="City" value={city} onChangeText={setCity} placeholder="e.g. Pune" />
          <TextField label="Total flats" value={flats} onChangeText={setFlats} keyboardType="number-pad" placeholder="120" />
          <Button label="Create community" onPress={handleCreate} loading={saving} fullWidth />
        </Card>
      )}

      {communities.loading || !communities.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        communities.data.map((community) => {
          const caretaker = findUser(community.caretakerId);
          return (
            <Card key={community.id}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="heading">{community.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {community.city} · {community.totalFlats} flats
                  </Text>
                </View>
                <Badge label={`${requestCount(community.id)} req`} tone="muted" />
              </View>
              <Text variant="caption" color="textSecondary">
                Caretaker: {caretaker ? caretaker.name : 'Unassigned'}
              </Text>
              <Text variant="caption" color="textSecondary">
                AMC services: {community.amcServiceIds.length}
              </Text>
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
});
