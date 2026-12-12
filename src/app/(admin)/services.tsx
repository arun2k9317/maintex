import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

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
import { useTheme } from '@/hooks/use-theme';
import {
  createService,
  deleteService,
  listServices,
  updateService,
} from '@/services/api';
import type { Service, ServiceCategory } from '@/types';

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
  const { colors } = useTheme();
  const { data, loading, reload } = useAsync(() => listServices(), []);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [durationMins, setDurationMins] = useState('60');
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setDurationMins('60');
    setCategoryIndex(0);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (service: Service) => {
    setEditingId(service.id);
    setName(service.name);
    setDescription(service.description);
    setPrice(String(service.basePrice));
    setDurationMins(String(service.estimatedDurationMins));
    const ci = CATEGORIES.indexOf(service.category);
    setCategoryIndex(ci >= 0 ? ci : 0);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Enter a service name.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category: CATEGORIES[categoryIndex],
        description: description.trim() || 'Service offering.',
        basePrice: Number(price) || 0,
        estimatedDurationMins: Number(durationMins) || 60,
      };
      if (editingId) {
        await updateService(editingId, payload);
      } else {
        await createService({ ...payload, active: true });
      }
      closeForm();
      reload();
    } catch (err: any) {
      Alert.alert('Could not save', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id: string, active: boolean) => {
    await updateService(id, { active: !active });
    reload();
  };

  const remove = (service: Service) => {
    Alert.alert('Delete service?', `${service.name} will be removed from the catalog.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteService(service.id);
          reload();
        },
      },
    ]);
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
          onPress={() => (showForm ? closeForm() : openAddForm())}
        />
      }
    >
      {showForm && (
        <Card style={styles.form}>
          <Text variant="heading">{editingId ? 'Edit service' : 'New service'}</Text>
          <TextField label="Service name" value={name} onChangeText={setName} placeholder="e.g. Geyser Repair" />
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="What this service includes"
            multiline
            numberOfLines={2}
          />
          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField
                label="Base price (₹)"
                value={price}
                onChangeText={setPrice}
                keyboardType="number-pad"
                placeholder="599"
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label="Duration (min)"
                value={durationMins}
                onChangeText={setDurationMins}
                keyboardType="number-pad"
                placeholder="60"
              />
            </View>
          </View>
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
          <Button
            label={editingId ? 'Save changes' : 'Create service'}
            onPress={handleSave}
            loading={saving}
            fullWidth
          />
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
              <View style={styles.headerActions}>
                <Pressable onPress={() => openEditForm(service)} hitSlop={8} style={styles.iconBtn}>
                  <Ionicons name="create-outline" size={18} color={colors.accent} />
                </Pressable>
                <Badge label={service.active ? 'Active' : 'Inactive'} tone={service.active ? 'solid' : 'outline'} />
              </View>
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
              <Button label="Delete" size="sm" variant="ghost" onPress={() => remove(service)} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md, marginBottom: Spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  inlineRow: { flexDirection: 'row', gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  iconBtn: { padding: Spacing.xs },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  loader: { paddingVertical: Spacing.xxl },
});