import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, Screen, Text, TextField, AmcTracker } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import {
  createProperty,
  findUser,
  listProperties,
  listRequests,
  getAmcUsageForProperty,
} from '@/services/api';

function PropertyAmcSection({ propertyId }: { propertyId: string }) {
  const { colors } = useTheme();
  const amcUsage = useAsync(() => getAmcUsageForProperty(propertyId), [propertyId]);

  if (amcUsage.loading || !amcUsage.data) {
    return <ActivityIndicator style={{ marginVertical: Spacing.md }} />;
  }

  const { flatUsageSummary, commonUsage } = amcUsage.data;

  if (flatUsageSummary.length === 0 && commonUsage.length === 0) {
    return (
      <View style={[styles.amcSection, { borderColor: colors.border }]}>
        <Text variant="caption" color="textSecondary">
          No AMC contract specified for this property.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.amcSection, { borderColor: colors.border }]}>
      <AmcTracker title="Overall Flat/Unit Quotas" usageList={flatUsageSummary} />
      <View style={styles.spacer} />
      <AmcTracker title="Common Space Quotas" usageList={commonUsage} />
    </View>
  );
}

export default function AdminCommunities() {
  const { colors } = useTheme();
  const properties = useAsync(() => listProperties(), []);
  const requests = useAsync(() => listRequests(), []);

  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Property Details
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [units, setUnits] = useState('');
  const [saving, setSaving] = useState(false);

  // AMC Contract Quotas State (Preloaded with standard defaults)
  const [plumbing, setPlumbing] = useState('2');
  const [electrical, setElectrical] = useState('2');
  const [hvac, setHvac] = useState('2');
  const [deepCleaning, setDeepCleaning] = useState('1');
  const [pestControl, setPestControl] = useState('2');
  const [emergencyCalls, setEmergencyCalls] = useState('3');
  const [commonDeepCleaning, setCommonDeepCleaning] = useState('4');
  const [commonPestControl, setCommonPestControl] = useState('4');

  const requestCount = (propertyId: string) =>
    (requests.data ?? []).filter((r) => r.propertyId === propertyId).length;

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await createProperty({
      name: name.trim(),
      propertyType: 'residential',
      address: '',
      city: city.trim(),
      totalUnits: Number(units) || 0,
      caretakerId: null,
      amcServiceIds: ['s1', 's3', 's5', 's7'], // Default basic service suite catalog
      amcContract: {
        plumbingChecksPerFlat: Number(plumbing) || 0,
        electricalChecksPerFlat: Number(electrical) || 0,
        hvacChecksPerFlat: Number(hvac) || 0,
        deepCleaningsPerFlat: Number(deepCleaning) || 0,
        pestControlsPerFlat: Number(pestControl) || 0,
        emergencyCallsPerFlat: Number(emergencyCalls) || 0,
        commonDeepCleanings: Number(commonDeepCleaning) || 0,
        commonPestControls: Number(commonPestControl) || 0,
      },
    });
    setSaving(false);
    setName('');
    setCity('');
    setUnits('');
    // Reset AMC states to defaults
    setPlumbing('2');
    setElectrical('2');
    setHvac('2');
    setDeepCleaning('1');
    setPestControl('2');
    setEmergencyCalls('3');
    setCommonDeepCleaning('4');
    setCommonPestControl('4');
    setShowForm(false);
    properties.reload();
  };

  return (
    <Screen
      title="Properties"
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
          <Text variant="heading" style={{ fontSize: 16 }}>Property Info</Text>
          <TextField label="Property name" value={name} onChangeText={setName} placeholder="e.g. Sunrise Towers" />
          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField label="City" value={city} onChangeText={setCity} placeholder="e.g. Pune" />
            </View>
            <View style={styles.flex}>
              <TextField label="Total units" value={units} onChangeText={setUnits} keyboardType="number-pad" placeholder="120" />
            </View>
          </View>

          <Text variant="heading" style={{ fontSize: 16, marginTop: Spacing.sm }}>AMC Contract Service Quotas</Text>
          
          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField label="Plumbing / Unit" value={plumbing} onChangeText={setPlumbing} keyboardType="number-pad" />
            </View>
            <View style={styles.flex}>
              <TextField label="Electrical / Unit" value={plumbing} onChangeText={setElectrical} keyboardType="number-pad" />
            </View>
          </View>

          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField label="HVAC / Unit" value={hvac} onChangeText={setHvac} keyboardType="number-pad" />
            </View>
            <View style={styles.flex}>
              <TextField label="Deep Clean / Unit" value={deepCleaning} onChangeText={setDeepCleaning} keyboardType="number-pad" />
            </View>
          </View>

          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField label="Pest Control / Unit" value={pestControl} onChangeText={setPestControl} keyboardType="number-pad" />
            </View>
            <View style={styles.flex}>
              <TextField label="Emergency Calls / Unit" value={emergencyCalls} onChangeText={setEmergencyCalls} keyboardType="number-pad" />
            </View>
          </View>

          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField label="Common Deep Clean" value={commonDeepCleaning} onChangeText={setCommonDeepCleaning} keyboardType="number-pad" />
            </View>
            <View style={styles.flex}>
              <TextField label="Common Pest Control" value={commonPestControl} onChangeText={setCommonPestControl} keyboardType="number-pad" />
            </View>
          </View>

          <Button label="Create property" onPress={handleCreate} loading={saving} fullWidth style={{ marginTop: Spacing.sm }} />
        </Card>
      )}

      {properties.loading || !properties.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        properties.data.map((property) => {
          const caretaker = findUser(property.caretakerId);
          const isExpanded = expandedId === property.id;
          return (
            <Card key={property.id} onPress={() => setExpandedId(isExpanded ? null : property.id)}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="heading">{property.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {property.city} · {property.totalUnits} units ({property.propertyType})
                  </Text>
                </View>
                <Badge label={`${requestCount(property.id)} req`} tone="muted" />
              </View>
              <Text variant="caption" color="textSecondary">
                Caretaker: {caretaker ? caretaker.name : 'Unassigned'}
              </Text>
              <Text variant="caption" color="textSecondary">
                AMC Quotas: {property.amcContract ? 'Configured' : 'None'} · Tap to view usage
              </Text>

              {isExpanded && (
                <PropertyAmcSection propertyId={property.id} />
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  inlineRow: { flexDirection: 'row', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  loader: { paddingVertical: Spacing.xxl },
  amcSection: {
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
    gap: Spacing.md,
  },
  spacer: {
    height: Spacing.xs,
  },
});
