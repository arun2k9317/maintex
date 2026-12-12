import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import SignatureScreen from 'react-native-signature-canvas';
import type { SignatureViewRef } from 'react-native-signature-canvas';

import {
  Badge,
  Button,
  Card,
  PriorityBadge,
  Screen,
  StarRating,
  StatusBadge,
  Text,
  TextField,
} from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import { useAsync } from '@/hooks/use-async';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '@/utils/date';
import {
  addWorkLog,
  assignTechnician,
  findProperty,
  findService,
  findUser,
  getRequestById,
  listStaff,
  listWorkLogs,
  submitCustomerRating,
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
  const isRaisedByUser =
    (user?.role === 'resident' || user?.role === 'public') && data?.raisedById === user?.id;

  // --- technician completion form state ---
  const [remarks, setRemarks] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [signature, setSignature] = useState<string | undefined>();
  const [showPad, setShowPad] = useState(false);
  const [busy, setBusy] = useState(false);
  const padRef = useRef<SignatureViewRef>(null);

  // --- star rating state (used during technician completion signing) ---
  const [completionRating, setCompletionRating] = useState(0);
  const [completionFeedback, setCompletionFeedback] = useState('');

  // --- resident post-completion rating state ---
  const [residentRating, setResidentRating] = useState(0);
  const [residentFeedback, setResidentFeedback] = useState('');
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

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
              rating: completionRating > 0 ? completionRating : undefined,
              ratingFeedback: completionFeedback.trim() || undefined,
            });
            setBusy(false);
            setRemarks('');
            setPhotos([]);
            setSignature(undefined);
            setCompletionRating(0);
            setCompletionFeedback('');
            reloadAll();
          }
        }
      ]
    );
  };

  const handleResidentRatingSubmit = async () => {
    if (residentRating < 1) {
      Alert.alert('Rating Required', 'Please tap a star to rate this service.');
      return;
    }
    setBusy(true);
    try {
      await submitCustomerRating(id, residentRating, residentFeedback.trim() || undefined);
      setRatingSubmitted(true);
      reloadAll();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to submit rating.');
    }
    setBusy(false);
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
  const hasExistingRating = !!data.customerRating;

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

            {/* ── Customer Signature ─────────────────────── */}
            <Text variant="label" color="textSecondary">
              Customer signature
            </Text>
            {signature ? (
              <View style={styles.sigDone}>
                <View
                  style={[
                    styles.sigPreviewWrap,
                    { borderColor: colors.border, backgroundColor: colors.surface },
                  ]}
                >
                  <Image source={{ uri: signature }} style={styles.sigPreview} resizeMode="contain" />
                </View>
                <Button label="Redo signature" size="sm" variant="ghost" onPress={() => setSignature(undefined)} />
              </View>
            ) : showPad ? (
              <View style={styles.sigPadOuter}>
                <Text variant="caption" color="textSecondary" style={styles.sigInstruction}>
                  Please sign below with your finger
                </Text>
                <View
                  style={[
                    styles.padWrap,
                    { borderColor: colors.border, backgroundColor: colors.surface },
                  ]}
                >
                  <SignatureScreen
                    ref={padRef}
                    onOK={(sig) => {
                      setSignature(sig);
                      setShowPad(false);
                    }}
                    onEmpty={() => setShowPad(false)}
                    descriptionText=""
                    clearText="Clear"
                    confirmText="Done"
                    penColor={colors.text}
                    dotSize={3}
                    minWidth={2}
                    maxWidth={4}
                    backgroundColor={colors.surface}
                    webStyle={`
                      .m-signature-pad {
                        box-shadow: none;
                        border: none;
                        margin: 0;
                      }
                      .m-signature-pad--body {
                        border: none;
                      }
                      .m-signature-pad--body canvas {
                        border-radius: 8px;
                      }
                      .m-signature-pad--footer {
                        display: flex;
                        justify-content: space-between;
                        padding: 8px 12px;
                        margin: 0;
                      }
                      .m-signature-pad--footer .button {
                        font-size: 15px;
                        font-weight: 600;
                        padding: 8px 20px;
                        border-radius: 8px;
                        border: none;
                        cursor: pointer;
                      }
                      .m-signature-pad--footer .button.clear {
                        background-color: ${colors.accentSecondary};
                        color: ${colors.accentText};
                      }
                      .m-signature-pad--footer .button.save {
                        background-color: ${colors.accent};
                        color: ${colors.accentText};
                      }
                      body, html {
                        margin: 0;
                        padding: 0;
                      }
                    `}
                  />
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => setShowPad(true)}
                style={[styles.sigPrompt, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}
              >
                <Ionicons name="pencil-outline" size={24} color={colors.textSecondary} />
                <Text variant="body" color="textSecondary">
                  Tap to capture signature
                </Text>
              </Pressable>
            )}

            {/* ── Customer Star Rating (optional during signing) ── */}
            <View style={[styles.ratingSection, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <Text variant="label" color="textSecondary" style={styles.ratingSectionTitle}>
                ⭐ Customer service rating (optional)
              </Text>
              <Text variant="caption" color="textSecondary" style={styles.ratingHint}>
                Hand the device to the customer to rate
              </Text>
              <StarRating
                value={completionRating}
                onChange={setCompletionRating}
                size={36}
                label=""
              />
              {completionRating > 0 && (
                <TextField
                  label="Feedback (optional)"
                  value={completionFeedback}
                  onChangeText={setCompletionFeedback}
                  placeholder="Any comments about the service?"
                  multiline
                  numberOfLines={2}
                  style={styles.feedbackInput}
                />
              )}
            </View>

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
                Scheduled: {formatDateTimeDDMMYYYY(data.scheduledFor)}
              </Text>
            )}
          </Card>
        )}

        {/* ── Completed: Rating Display / Rate Now Card ─────────── */}
        {data.status === 'completed' && (
          <Card style={styles.ratingCard}>
            {hasExistingRating || ratingSubmitted ? (
              <>
                <View style={styles.ratingHeaderRow}>
                  <Ionicons name="star" size={20} color={colors.statusWarning} />
                  <Text variant="heading" style={styles.ratingHeading}>Service Rating</Text>
                </View>
                <StarRating
                  value={ratingSubmitted ? residentRating : (data.customerRating ?? 0)}
                  readonly
                  size={28}
                />
                {(ratingSubmitted ? residentFeedback : data.customerFeedback) ? (
                  <View style={[styles.feedbackBubble, { backgroundColor: colors.surfaceElevated }]}>
                    <Text variant="caption" color="textSecondary" style={styles.feedbackQuote}>
                      "{ratingSubmitted ? residentFeedback : data.customerFeedback}"
                    </Text>
                  </View>
                ) : null}
                <Text variant="caption" color="textSecondary">
                  Thank you for your feedback!
                </Text>
              </>
            ) : isRaisedByUser ? (
              <>
                <View style={styles.ratingHeaderRow}>
                  <Ionicons name="star-outline" size={20} color={colors.statusWarning} />
                  <Text variant="heading" style={styles.ratingHeading}>Rate this service</Text>
                </View>
                <Text variant="caption" color="textSecondary" style={styles.ratePrompt}>
                  How was your experience? Tap the stars to rate.
                </Text>
                <StarRating
                  value={residentRating}
                  onChange={setResidentRating}
                  size={36}
                />
                {residentRating > 0 && (
                  <TextField
                    label="Feedback (optional)"
                    value={residentFeedback}
                    onChangeText={setResidentFeedback}
                    placeholder="Tell us about your experience..."
                    multiline
                    numberOfLines={2}
                    style={styles.feedbackInput}
                  />
                )}
                <Button
                  label="Submit Rating"
                  onPress={handleResidentRatingSubmit}
                  loading={busy}
                  disabled={residentRating < 1}
                  fullWidth
                />
              </>
            ) : (
              <>
                <View style={styles.ratingHeaderRow}>
                  <Ionicons name="star-outline" size={20} color={colors.textSecondary} />
                  <Text variant="heading" style={styles.ratingHeading}>No rating yet</Text>
                </View>
                <Text variant="caption" color="textSecondary">
                  The customer has not rated this service yet.
                </Text>
              </>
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
                  {formatDateDDMMYYYY(log.createdAt)}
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
              {/* Show rating in work log if present */}
              {log.rating && log.rating > 0 && (
                <View style={styles.logRating}>
                  <StarRating value={log.rating} readonly size={16} compact />
                  {log.ratingFeedback ? (
                    <Text variant="caption" color="textSecondary" style={styles.logFeedback}>
                      "{log.ratingFeedback}"
                    </Text>
                  ) : null}
                </View>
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
  /* ── Improved Signature Styles ──────────────────── */
  sigDone: { gap: Spacing.sm },
  sigPreviewWrap: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.xs,
  },
  sigPreview: { width: '100%', height: 120, borderRadius: Radius.sm },
  sigPadOuter: { gap: Spacing.xs },
  sigInstruction: { textAlign: 'center', marginBottom: 4 },
  padWrap: {
    height: 280,
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  sigPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
  },
  /* ── Rating Section Styles ─────────────────────── */
  ratingSection: {
    padding: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  ratingSectionTitle: {
    fontWeight: '600',
  },
  ratingHint: {
    marginBottom: Spacing.xs,
    fontStyle: 'italic',
  },
  feedbackInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  ratingCard: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  ratingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ratingHeading: {
    fontSize: 16,
  },
  ratePrompt: {
    marginBottom: Spacing.xs,
  },
  feedbackBubble: {
    padding: Spacing.md,
    borderRadius: Radius.sm,
    marginTop: Spacing.xs,
  },
  feedbackQuote: {
    fontStyle: 'italic',
  },
  logRating: {
    marginTop: Spacing.sm,
    gap: 4,
  },
  logFeedback: {
    fontStyle: 'italic',
    marginTop: 2,
  },
  sectionTitle: { marginTop: Spacing.lg },
});
