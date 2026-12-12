import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, Screen, Text, TextField, AmcTracker } from '@/components';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import {
  createProperty,
  deleteProperty,
  findUser,
  listProperties,
  listRequests,
  getAmcUsageForProperty,
  updateProperty,
} from '@/services/api';
import type { AmcContract, Property } from '@/types';

const DEFAULT_AMC: AmcContract = {
  plumbingChecksPerFlat: 2,
  electricalChecksPerFlat: 2,
  hvacChecksPerFlat: 2,
  deepCleaningsPerFlat: 1,
  pestControlsPerFlat: 2,
  emergencyCallsPerFlat: 3,
  commonDeepCleanings: 4,
  commonPestControls: 4,
};

function amcFromStrings(
  plumbing: string,
  electrical: string,
  hvac: string,
  deepCleaning: string,
  pestControl: string,
  emergencyCalls: string,
  commonDeepCleaning: string,
  commonPestControl: string,
): AmcContract {
  return {
    plumbingChecksPerFlat: Number(plumbing) || 0,
    electricalChecksPerFlat: Number(electrical) || 0,
    hvacChecksPerFlat: Number(hvac) || 0,
    deepCleaningsPerFlat: Number(deepCleaning) || 0,
    pestControlsPerFlat: Number(pestControl) || 0,
    emergencyCallsPerFlat: Number(emergencyCalls) || 0,
    commonDeepCleanings: Number(commonDeepCleaning) || 0,
    commonPestControls: Number(commonPestControl) || 0,
  };
}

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [units, setUnits] = useState('');
  const [saving, setSaving] = useState(false);

  const [plumbing, setPlumbing] = useState(String(DEFAULT_AMC.plumbingChecksPerFlat));
  const [electrical, setElectrical] = useState(String(DEFAULT_AMC.electricalChecksPerFlat));
  const [hvac, setHvac] = useState(String(DEFAULT_AMC.hvacChecksPerFlat));
  const [deepCleaning, setDeepCleaning] = useState(String(DEFAULT_AMC.deepCleaningsPerFlat));
  const [pestControl, setPestControl] = useState(String(DEFAULT_AMC.pestControlsPerFlat));
  const [emergencyCalls, setEmergencyCalls] = useState(String(DEFAULT_AMC.emergencyCallsPerFlat));
  const [commonDeepCleaning, setCommonDeepCleaning] = useState(String(DEFAULT_AMC.commonDeepCleanings));
  const [commonPestControl, setCommonPestControl] = useState(String(DEFAULT_AMC.commonPestControls));

  const resetAmcFields = (contract?: AmcContract) => {
    const c = contract ?? DEFAULT_AMC;
    setPlumbing(String(c.plumbingChecksPerFlat));
    setElectrical(String(c.electricalChecksPerFlat));
    setHvac(String(c.hvacChecksPerFlat));
    setDeepCleaning(String(c.deepCleaningsPerFlat));
    setPestControl(String(c.pestControlsPerFlat));
    setEmergencyCalls(String(c.emergencyCallsPerFlat));
    setCommonDeepCleaning(String(c.commonDeepCleanings));
    setCommonPestControl(String(c.commonPestControls));
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCity('');
    setUnits('');
    resetAmcFields();
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (property: Property) => {
    setEditingId(property.id);
    setName(property.name);
    setCity(property.city);
    setUnits(String(property.totalUnits));
    resetAmcFields(property.amcContract);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const requestCount = (propertyId: string) =>
    (requests.data ?? []).filter((r) => r.propertyId === propertyId).length;

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Enter the property name.');
      return;
    }
    setSaving(true);
    try {
      const amcContract = amcFromStrings(
        plumbing,
        electrical,
        hvac,
        deepCleaning,
        pestControl,
        emergencyCalls,
        commonDeepCleaning,
        commonPestControl,
      );

      if (editingId) {
        await updateProperty(editingId, {
          name: name.trim(),
          city: city.trim(),
          totalUnits: Number(units) || 0,
          amcContract,
        });
      } else {
        await createProperty({
          name: name.trim(),
          propertyType: 'residential',
          address: '',
          city: city.trim(),
          totalUnits: Number(units) || 0,
          caretakerId: null,
          amcServiceIds: ['s1', 's3', 's5', 's7'],
          amcContract,
        });
      }
      closeForm();
      properties.reload();
    } catch (err: any) {
      Alert.alert('Could not save', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = (property: Property) => {
    Alert.alert('Delete property?', `${property.name} will be removed permanently.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteProperty(property.id);
            if (expandedId === property.id) setExpandedId(null);
            properties.reload();
          } catch (err: any) {
            Alert.alert('Could not delete', err?.message ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  const renderAmcFormFields = () => (
    <>
      <Text variant="heading" style={{ fontSize: 16, marginTop: Spacing.sm }}>
        AMC Contract Service Quotas
      </Text>

      <View style={styles.inlineRow}>
        <View style={styles.flex}>
          <TextField label="Plumbing / Unit" value={plumbing} onChangeText={setPlumbing} keyboardType="number-pad" />
        </View>
        <View style={styles.flex}>
          <TextField label="Electrical / Unit" value={electrical} onChangeText={setElectrical} keyboardType="number-pad" />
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
          <TextField
            label="Emergency Calls / Unit"
            value={emergencyCalls}
            onChangeText={setEmergencyCalls}
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View style={styles.inlineRow}>
        <View style={styles.flex}>
          <TextField
            label="Common Deep Clean"
            value={commonDeepCleaning}
            onChangeText={setCommonDeepCleaning}
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.flex}>
          <TextField
            label="Common Pest Control"
            value={commonPestControl}
            onChangeText={setCommonPestControl}
            keyboardType="number-pad"
          />
        </View>
      </View>
    </>
  );

  return (
    <Screen
      title="Properties"
      subtitle="Associations & caretakers"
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
          <Text variant="heading" style={{ fontSize: 16 }}>
            {editingId ? 'Edit property' : 'Property info'}
          </Text>
          <TextField label="Property name" value={name} onChangeText={setName} placeholder="e.g. Sunrise Towers" />
          <View style={styles.inlineRow}>
            <View style={styles.flex}>
              <TextField label="City" value={city} onChangeText={setCity} placeholder="e.g. Pune" />
            </View>
            <View style={styles.flex}>
              <TextField label="Total units" value={units} onChangeText={setUnits} keyboardType="number-pad" placeholder="120" />
            </View>
          </View>
          {renderAmcFormFields()}
          <Button
            label={editingId ? 'Save changes' : 'Create property'}
            onPress={handleSave}
            loading={saving}
            fullWidth
            style={{ marginTop: Spacing.sm }}
          />
        </Card>
      )}

      {properties.loading || !properties.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : properties.data.length === 0 ? (
        <Text variant="body" color="textSecondary" style={styles.emptyHint}>
          No properties yet. Tap Add to register an association or building.
        </Text>
      ) : (
        properties.data.map((property) => {
          const caretaker = findUser(property.caretakerId);
          const isExpanded = expandedId === property.id;
          return (
            <Card key={property.id}>
              <View style={styles.row}>
                <Pressable
                  style={styles.flex}
                  onPress={() => setExpandedId(isExpanded ? null : property.id)}
                >
                  <Text variant="heading">{property.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {property.city} · {property.totalUnits} units ({property.propertyType})
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    Caretaker: {caretaker ? caretaker.name : 'Unassigned'}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    AMC Quotas: {property.amcContract ? 'Configured' : 'None'} · Tap to view usage
                  </Text>
                </Pressable>
                <View style={styles.headerActions}>
                  <Pressable onPress={() => openEditForm(property)} hitSlop={8} style={styles.iconBtn}>
                    <Ionicons name="create-outline" size={18} color={colors.accent} />
                  </Pressable>
                  <Pressable onPress={() => handleRemove(property)} hitSlop={8} style={styles.iconBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.statusDanger} />
                  </Pressable>
                  <Badge label={`${requestCount(property.id)} req`} tone="muted" />
                </View>
              </View>

              {isExpanded && <PropertyAmcSection propertyId={property.id} />}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.sm, marginBottom: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.md },
  inlineRow: { flexDirection: 'row', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconBtn: { padding: Spacing.xs },
  loader: { paddingVertical: Spacing.xxl },
  emptyHint: { paddingVertical: Spacing.lg },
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