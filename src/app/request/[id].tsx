import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import SignatureScreen from 'react-native-signature-canvas';
import type { SignatureViewRef } from 'react-native-signature-canvas';

import {
  Badge,
  Button,
  Card,
  PriorityBadge,
  Screen,
  StatusBadge,
  Text,
  TextField,
} from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import { useAsync } from '@/hooks/use-async';
import {
  addWorkLog,
  assignTechnician,
  findProperty,
  findService,
  findUser,
  getRequestById,
  listStaff,
  listWorkLogs,
  updateRequestStatus,
} from '@/services/api';
import { getPropertyLabels } from '@/constants/property-labels';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const request = useAsync(() => getRequestById(id), [id]);
  const logs = useAsync(() => listWorkLogs(id), [id]);
  const staff = useAsync(() => listStaff(), []);

  const data = request.data;
  const service = findService(data?.serviceId);
  const property = findProperty(data?.propertyId);
  const raisedBy = findUser(data?.raisedById);
  const technician = findUser(data?.assignedTechnicianId);

  const isManager = user?.role === 'admin' || user?.role === 'caretaker';
  const isAssignedTech =
    user?.role === 'technician' && data?.assignedTechnicianId === user.id;

  // --- technician completion form state ---
  const [remarks, setRemarks] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [signature, setSignature] = useState<string | undefined>();
  const [showPad, setShowPad] = useState(false);
  const [busy, setBusy] = useState(false);
  const padRef = useRef<SignatureViewRef>(null);

  const reloadAll = () => {
    request.reload();
    logs.reload();
  };

  const assign = async (technicianId: string) => {
    const techName = staff.data?.find((s) => s.id === technicianId)?.name || 'this technician';
    Alert.alert(
      "Confirm Assignment",
      `Are you sure you want to assign ${techName} to this request?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            setBusy(true);
            await assignTechnician(id, technicianId);
            setBusy(false);
            reloadAll();
          }
        }
      ]
    );
  };

  const startJob = async () => {
    Alert.alert(
      "Start Work?",
      "Are you sure you want to change this ticket status to In Progress?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Start",
          onPress: async () => {
            setBusy(true);
            await updateRequestStatus(id, 'in_progress');
            setBusy(false);
            reloadAll();
          }
        }
      ]
    );
  };

  const addPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.5 });
    if (!result.canceled && result.assets[0]) {
      setPhotos((prev) => [...prev, result.assets[0].uri]);
    }
  };

  const complete = async () => {
    if (!user) return;
    Alert.alert(
      "Submit and Close Job?",
      "Are you sure you have completed the service request and wish to submit the work log?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Submit",
          onPress: async () => {
            setBusy(true);
            await addWorkLog({
              requestId: id,
              technicianId: user.id,
              status: 'completed',
              remarks: remarks.trim() || 'Task completed.',
              photoUris: photos,
              signatureUri: signature,
            });
            setBusy(false);
            setRemarks('');
            setPhotos([]);
            setSignature(undefined);
            reloadAll();
          }
        }
      ]
    );
  };

  if (request.loading || !data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Request' }} />
        <Screen title="Request">
          <ActivityIndicator style={styles.loader} />
        </Screen>
      </>
    );
  }

  const labels = getPropertyLabels(property?.propertyType);

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: data.ticketNo }} />
      <Screen title={service?.name ?? 'Request'} subtitle={data.ticketNo}>
        {/* Summary */}
        <Card>
          <View style={styles.row}>
            <StatusBadge status={data.status} />
            <PriorityBadge priority={data.priority} />
          </View>
          <Text variant="body" color="textSecondary">
            {data.description}
          </Text>
          <View style={styles.metaList}>
            {data.propertyId ? (
              <>
                <Meta label={labels.property} value={property?.name ?? '—'} />
                <Meta label="Location" value={data.unitNumber ? `${labels.unit} ${data.unitNumber}` : 'Common area'} />
              </>
            ) : (
              <Meta label="Service Address" value={data.address ?? '—'} />
            )}
            <Meta label="Raised by" value={raisedBy ? `${raisedBy.name} (${data.raisedByRole})` : '—'} />
            <Meta label="Technician" value={technician?.name ?? 'Unassigned'} />
          </View>
        </Card>

        {/* Manager: assign technician */}
        {isManager && data.status === 'pending' && (
          <Card style={styles.gap}>
            <Text variant="heading">Assign a technician</Text>
            {staff.data?.map((member) => (
              <View key={member.id} style={styles.assignRow}>
                <View style={styles.flex}>
                  <Text variant="body">{member.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {member.skills.join(', ')} · {member.available ? 'Available' : 'Busy'}
                  </Text>
                </View>
                <Button label="Assign" size="sm" onPress={() => assign(member.id)} disabled={busy} />
              </View>
            ))}
          </Card>
        )}

        {/* Technician workflow */}
        {isAssignedTech && data.status !== 'completed' && (
          <Card style={styles.gap}>
            <Text variant="heading">Update task</Text>

            {data.status === 'assigned' && (
              <Button label="Start job" onPress={startJob} loading={busy} fullWidth />
            )}

            <TextField
              label="Completion remarks"
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Describe the work done"
              multiline
              numberOfLines={3}
              style={styles.textArea}
            />

            <Text variant="label" color="textSecondary">
              Photos
            </Text>
            <View style={styles.photoRow}>
              {photos.map((uri) => (
                <Image key={uri} source={{ uri }} style={styles.thumb} />
              ))}
              <Pressable
                onPress={addPhoto}
                style={[styles.addPhoto, { borderColor: colors.borderStrong }]}
              >
                <Ionicons name="camera-outline" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text variant="label" color="textSecondary">
              Customer signature
            </Text>
            {signature ? (
              <View style={styles.sigDone}>
                <Image source={{ uri: signature }} style={styles.sigPreview} resizeMode="contain" />
                <Button label="Redo" size="sm" variant="ghost" onPress={() => setSignature(undefined)} />
              </View>
            ) : showPad ? (
              <View style={[styles.padWrap, { borderColor: colors.border }]}>
                <SignatureScreen
                  ref={padRef}
                  onOK={(sig) => {
                    setSignature(sig);
                    setShowPad(false);
                  }}
                  onEmpty={() => setShowPad(false)}
                  descriptionText="Sign above"
                  webStyle={`.m-signature-pad--footer { display: flex; }`}
                />
              </View>
            ) : (
              <Button
                label="Capture signature"
                size="sm"
                variant="secondary"
                onPress={() => setShowPad(true)}
              />
            )}

            <Button
              label="Complete task"
              onPress={complete}
              loading={busy}
              disabled={data.status === 'pending'}
              fullWidth
            />
          </Card>
        )}

        {/* Resident: technician contact while in progress */}
        {user?.role === 'resident' && technician && data.status !== 'completed' && (
          <Card>
            <Text variant="heading">Your technician</Text>
            <Text variant="body">{technician.name}</Text>
            <Text variant="caption" color="textSecondary">
              {technician.phone}
            </Text>
            {data.scheduledFor && (
              <Text variant="caption" color="textSecondary">
                Scheduled: {new Date(data.scheduledFor).toLocaleString()}
              </Text>
            )}
          </Card>
        )}

        {/* Work log history */}
        <Text variant="heading" style={styles.sectionTitle}>
          Work log
        </Text>
        {logs.loading ? (
          <ActivityIndicator style={styles.loader} />
        ) : !logs.data || logs.data.length === 0 ? (
          <Text variant="caption" color="textSecondary">
            No activity recorded yet.
          </Text>
        ) : (
          logs.data.map((log) => (
            <Card key={log.id}>
              <View style={styles.row}>
                <Badge label={log.status.replace('_', ' ')} tone="muted" />
                <Text variant="caption" color="textSecondary">
                  {new Date(log.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <Text variant="body" color="textSecondary">
                {log.remarks}
              </Text>
              {log.photoUris.length > 0 && (
                <View style={styles.photoRow}>
                  {log.photoUris.map((uri) => (
                    <Image key={uri} source={{ uri }} style={styles.thumb} />
                  ))}
                </View>
              )}
              {log.signatureUri && (
                <Image source={{ uri: log.signatureUri }} style={styles.sigPreview} resizeMode="contain" />
              )}
            </Card>
          ))
        )}
      </Screen>
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
      <Text variant="body">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: Spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gap: { gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  metaList: { gap: Spacing.sm, marginTop: Spacing.sm },
  metaItem: { gap: 2 },
  assignRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  thumb: { width: 64, height: 64, borderRadius: Radius.sm },
  addPhoto: {
    width: 64,
    height: 64,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sigDone: { gap: Spacing.sm },
  sigPreview: { width: '100%', height: 120, backgroundColor: '#fff', borderRadius: Radius.sm },
  padWrap: { height: 220, borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.md, overflow: 'hidden' },
  sectionTitle: { marginTop: Spacing.lg },
});
