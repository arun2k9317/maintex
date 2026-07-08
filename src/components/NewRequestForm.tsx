import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { createRequest, listServices } from '@/services/api';
import type { RequestPriority, UserRole } from '@/types';

import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';
import { TextField } from './TextField';

interface NewRequestFormProps {
  communityId?: string;
  raisedById: string;
  raisedByRole: UserRole;
  /** Fixed flat (resident) or undefined for a common-area / on-behalf request. */
  flatNumber?: string;
  /** Limit selectable services to a community's AMC catalog when provided. */
  allowedServiceIds?: string[];
  initialAddress?: string;
  onCreated: () => void;
}

const PRIORITIES: RequestPriority[] = ['low', 'medium', 'high'];

export function NewRequestForm({
  communityId,
  raisedById,
  raisedByRole,
  flatNumber,
  allowedServiceIds,
  initialAddress,
  onCreated,
}: NewRequestFormProps) {
  const { data: services } = useAsync(() => listServices(), []);
  const catalog = (services ?? [])
    .filter((s) => s.active)
    .filter((s) => !allowedServiceIds || allowedServiceIds.includes(s.id));

  const [serviceId, setServiceId] = useState<string | null>(null);
  const [priority, setPriority] = useState<RequestPriority>('medium');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState(initialAddress ?? '');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!serviceId || !description.trim()) return;
    if (!communityId && !address.trim()) return;
    setSaving(true);
    await createRequest({
      serviceId,
      communityId,
      flatNumber,
      address: communityId ? undefined : address.trim(),
      raisedById,
      raisedByRole,
      priority,
      description: description.trim(),
    });
    setSaving(false);
    setServiceId(null);
    setPriority('medium');
    setDescription('');
    onCreated();
  };

  return (
    <Card style={styles.form}>
      <Text variant="heading">Raise a request</Text>

      <Text variant="label" color="textSecondary">
        Service
      </Text>
      <View style={styles.chips}>
        {catalog.map((service) => (
          <Button
            key={service.id}
            label={service.name}
            size="sm"
            variant={serviceId === service.id ? 'primary' : 'secondary'}
            onPress={() => setServiceId(service.id)}
          />
        ))}
      </View>

      <Text variant="label" color="textSecondary">
        Priority
      </Text>
      <View style={styles.chips}>
        {PRIORITIES.map((p) => (
          <Button
            key={p}
            label={p[0].toUpperCase() + p.slice(1)}
            size="sm"
            variant={priority === p ? 'primary' : 'secondary'}
            onPress={() => setPriority(p)}
          />
        ))}
      </View>

      {!communityId && (
        <TextField
          label="Service Address"
          value={address}
          onChangeText={setAddress}
          placeholder="Where should the technician visit?"
          multiline
          numberOfLines={2}
          style={styles.addressArea}
        />
      )}

      <TextField
        label="Describe the issue"
        value={description}
        onChangeText={setDescription}
        placeholder="What needs attention?"
        multiline
        numberOfLines={3}
        style={styles.textArea}
      />

      <Button
        label="Submit request"
        onPress={submit}
        loading={saving}
        disabled={!serviceId || !description.trim() || (!communityId && !address.trim())}
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  addressArea: { minHeight: 60, textAlignVertical: 'top' },
});
