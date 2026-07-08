import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  Screen,
  Text,
  TextField,
} from '@/components';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import {
  createService,
  deleteService,
  listServices,
  updateService,
} from '@/services/api';
import type { ServiceCategory } from '@/types';

const CATEGORIES: ServiceCategory[] = [
  'AC',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Painting',
  'Pest Control',
  'Carpentry',
  'General',
];

export default function AdminServices() {
  const { data, loading, reload } = useAsync(() => listServices(), []);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setName('');
    setPrice('');
    setCategoryIndex(0);
    setShowForm(false);
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await createService({
      name: name.trim(),
      category: CATEGORIES[categoryIndex],
      description: 'Newly added service.',
      basePrice: Number(price) || 0,
      estimatedDurationMins: 60,
      active: true,
    });
    setSaving(false);
    resetForm();
    reload();
  };

  const toggleActive = async (id: string, active: boolean) => {
    await updateService(id, { active: !active });
    reload();
  };

  const remove = async (id: string) => {
    await deleteService(id);
    reload();
  };

  return (
    <Screen
      title="Services"
      subtitle="Manage the service catalog"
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
          <TextField label="Service name" value={name} onChangeText={setName} placeholder="e.g. Geyser Repair" />
          <TextField
            label="Base price (₹)"
            value={price}
            onChangeText={setPrice}
            keyboardType="number-pad"
            placeholder="599"
          />
          <Text variant="label" color="textSecondary">
            Category
          </Text>
          <View style={styles.chips}>
            {CATEGORIES.map((cat, i) => (
              <Button
                key={cat}
                label={cat}
                size="sm"
                variant={i === categoryIndex ? 'primary' : 'secondary'}
                onPress={() => setCategoryIndex(i)}
              />
            ))}
          </View>
          <Button label="Create service" onPress={handleCreate} loading={saving} fullWidth />
        </Card>
      )}

      {loading || !data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        data.map((service) => (
          <Card key={service.id}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="heading">{service.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {service.category} · ₹{service.basePrice} · {service.estimatedDurationMins} min
                </Text>
              </View>
              <Badge label={service.active ? 'Active' : 'Inactive'} tone={service.active ? 'solid' : 'outline'} />
            </View>
            <Text variant="body" color="textSecondary" numberOfLines={2}>
              {service.description}
            </Text>
            <View style={styles.actions}>
              <Button
                label={service.active ? 'Deactivate' : 'Activate'}
                size="sm"
                variant="secondary"
                onPress={() => toggleActive(service.id, service.active)}
              />
              <Button label="Delete" size="sm" variant="ghost" onPress={() => remove(service.id)} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  loader: { paddingVertical: Spacing.xxl },
});
