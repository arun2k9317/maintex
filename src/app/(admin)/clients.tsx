import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, Text, TextField } from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import {
  SERVICE_CLIENT_TYPES,
  ServiceClient,
  ServiceClientType,
  clientTypeLabel,
  createServiceClient,
  deleteServiceClient,
  listServiceClients,
  updateServiceClient,
} from '@/services/serviceClients';

export default function AdminClients() {
  const { colors } = useTheme();
  const clients = useAsync(() => listServiceClients(), []);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const [clientType, setClientType] = useState<ServiceClientType>('individual');
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setClientType('individual');
    setName('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setLocation('');
    setNotes('');
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (client: ServiceClient) => {
    setEditingId(client.id);
    setClientType(client.clientType);
    setName(client.name);
    setContactPerson(client.contactPerson ?? '');
    setPhone(client.phone ?? '');
    setEmail(client.email ?? '');
    setLocation(client.location);
    setNotes(client.notes ?? '');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const chipStyle = (active: boolean) => [
    styles.chip,
    {
      borderColor: active ? colors.accent : colors.border,
      backgroundColor: active ? colors.accent : colors.surface,
    },
  ];

  const chipText = (active: boolean) => ({
    color: active ? colors.accentText : colors.textSecondary,
  });

  const filtered = useMemo(() => {
    const list = clients.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => {
      const hay = `${c.name} ${c.location} ${c.phone ?? ''} ${c.contactPerson ?? ''} ${clientTypeLabel(c.clientType)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [clients.data, search]);

  const handleSave = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Name required', 'Enter the client or property name.');
      return;
    }
    if (location.trim().length < 2) {
      Alert.alert('Location required', 'Enter the address or area for this client.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        clientType,
        name,
        contactPerson,
        phone,
        email,
        location,
        notes,
      };
      if (editingId) {
        await updateServiceClient(editingId, payload);
        Alert.alert('Client updated', `${name.trim()} has been saved.`);
      } else {
        await createServiceClient(payload);
        Alert.alert('Client added', `${name.trim()} is now in your client directory.`);
      }
      closeForm();
      clients.reload();
    } catch (err: any) {
      Alert.alert(
        editingId ? 'Could not update client' : 'Could not add client',
        err?.message ?? 'Database error. Run service_clients SQL if the table is missing.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = (client: ServiceClient) => {
    Alert.alert('Remove client?', `${client.name} will be removed from the directory.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteServiceClient(client.id);
            clients.reload();
          } catch (err: any) {
            Alert.alert('Could not remove', err?.message ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <Screen
      title="Clients"
      subtitle="Flats, homes, offices, hospitals & more"
      onRefresh={clients.reload}
      refreshing={clients.loading}
      headerRight={
        <Button
          label={showForm ? 'Close' : 'Add Client'}
          size="sm"
          variant={showForm ? 'secondary' : 'primary'}
          onPress={() => (showForm ? closeForm() : openAddForm())}
        />
      }
    >
      {showForm && (
        <Card style={styles.formCard}>
          <Text variant="heading" style={styles.formTitle}>
            {editingId ? 'Edit Client' : 'New Client'}
          </Text>

          <Text variant="label" color="textSecondary">Client type</Text>
          <View style={styles.chipRow}>
            {SERVICE_CLIENT_TYPES.map((t) => (
              <Pressable
                key={t.value}
                onPress={() => setClientType(t.value)}
                style={chipStyle(clientType === t.value)}
              >
                <Text variant="caption" style={chipText(clientType === t.value)}>{t.label}</Text>
              </Pressable>
            ))}
          </View>

          <TextField label="Client / Property name" value={name} onChangeText={setName} placeholder="e.g. Skyline Oasis / City Hospital" />
          <TextField label="Contact person (optional)" value={contactPerson} onChangeText={setContactPerson} placeholder="e.g. Association secretary" />
          <TextField label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <TextField label="Email (optional)" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextField label="Location / Address" value={location} onChangeText={setLocation} placeholder="e.g. Kakkanad, Kochi" />
          <TextField
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={2}
            style={styles.multiline}
          />

          <Button
            label={editingId ? 'Save Changes' : 'Save Client'}
            onPress={handleSave}
            loading={saving}
            fullWidth
          />
        </Card>
      )}

      <TextField
        placeholder="Search clients..."
        value={search}
        onChangeText={setSearch}
        containerStyle={styles.searchWrap}
      />

      {clients.loading && !clients.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : clients.error ? (
        <EmptyState title="Could not load clients" message={clients.error.message} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={clients.data?.length ? 'No matches' : 'No clients yet'}
          message="Add clients here or from the Daily Work tab when logging work."
        />
      ) : (
        filtered.map((c) => (
          <Card key={c.id} style={styles.clientCard}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="heading">{c.name}</Text>
                <Badge label={clientTypeLabel(c.clientType)} tone="muted" />
              </View>
              <View style={styles.cardActions}>
                <Pressable onPress={() => openEditForm(c)} hitSlop={8} style={styles.iconBtn}>
                  <Ionicons name="create-outline" size={18} color={colors.accent} />
                </Pressable>
                <Pressable onPress={() => handleRemove(c)} hitSlop={8} style={styles.iconBtn}>
                  <Ionicons name="trash-outline" size={18} color={colors.statusDanger} />
                </Pressable>
              </View>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
              <Text variant="caption" color="textSecondary">{c.location}</Text>
            </View>
            {c.contactPerson ? (
              <Text variant="caption" color="textSecondary">Contact: {c.contactPerson}</Text>
            ) : null}
            {c.phone ? (
              <Text variant="caption" color="textSecondary">Phone: {c.phone}</Text>
            ) : null}
            {c.notes ? (
              <Text variant="caption" color="textSecondary" style={styles.notes}>{c.notes}</Text>
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  formCard: { padding: Spacing.lg, gap: Spacing.sm, marginBottom: Spacing.md },
  formTitle: { marginBottom: Spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  multiline: { minHeight: 56, textAlignVertical: 'top' },
  searchWrap: { marginBottom: Spacing.sm },
  loader: { paddingVertical: Spacing.xxl },
  clientCard: { padding: Spacing.md, gap: Spacing.xs, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  flex: { flex: 1, gap: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  notes: { marginTop: 2 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconBtn: { padding: Spacing.xs },
});