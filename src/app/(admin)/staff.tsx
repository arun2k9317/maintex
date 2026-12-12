import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, Text, TextField } from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import {
  createStaff,
  deleteStaff,
  listRequests,
  listStaff,
  updateStaff,
  updateStaffAvailability,
  uploadStaffAvatar,
} from '@/services/api';
import type { TechnicianUser } from '@/types';

const SKILL_OPTIONS = [
  'Plumbing',
  'Electrical',
  'AC',
  'Deep Cleaning',
  'Pest Control',
  'Painting / Civil',
  'General',
];

const AVATAR_SIZE = 68;
const FORM_AVATAR_SIZE = 88;

function staffInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

function StaffListAvatar({ member }: { member: TechnicianUser }) {
  const { colors } = useTheme();

  if (member.avatarUrl) {
    return <Image source={{ uri: member.avatarUrl }} style={styles.avatarImage} />;
  }

  return (
    <View
      style={[
        styles.avatarPlaceholder,
        { backgroundColor: colors.tint + '18', borderColor: colors.tint + '55' },
      ]}
    >
      <Text variant="heading" style={{ fontSize: 22, lineHeight: 26, color: colors.tint }}>
        {staffInitials(member.name)}
      </Text>
    </View>
  );
}

export default function AdminStaff() {
  const staff = useAsync(() => listStaff(), []);
  const requests = useAsync(() => listRequests(), []);
  const router = useRouter();
  const { colors } = useTheme();
  const { user: currentUser } = useAuth();

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('maintex123');
  const [staffType, setStaffType] = useState<'technician' | 'helper'>('technician');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [formAvatarUrl, setFormAvatarUrl] = useState<string | undefined>();
  const [pendingAvatarUri, setPendingAvatarUri] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setEmail('');
    setPassword('maintex123');
    setStaffType('technician');
    setSelectedSkills([]);
    setFormAvatarUrl(undefined);
    setPendingAvatarUri(null);
    setUploadingAvatar(false);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (member: TechnicianUser) => {
    setEditingId(member.id);
    setName(member.name);
    setPhone(member.phone ?? '');
    setEmail(member.email ?? '');
    setStaffType(member.staffType ?? 'technician');
    setSelectedSkills([...(member.skills ?? [])]);
    setFormAvatarUrl(member.avatarUrl);
    setPendingAvatarUri(null);
    setShowForm(true);
  };

  const handleFormPickAvatar = async () => {
    if (!editingId) return;

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access', 'Allow gallery access to upload a profile photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]?.uri) return;

      const localUri = result.assets[0].uri;
      setPendingAvatarUri(localUri);
      setUploadingAvatar(true);

      const publicUrl = await uploadStaffAvatar(editingId, localUri);
      setFormAvatarUrl(publicUrl);
      setPendingAvatarUri(null);
      staff.reload();
    } catch (err: any) {
      setPendingAvatarUri(null);
      Alert.alert('Upload failed', err?.message ?? 'Could not upload photo. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const handleSaveWorker = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Name required', 'Please enter the worker’s full name.');
      return;
    }
    if (phone.trim().length < 7) {
      Alert.alert('Phone required', 'Please enter a valid phone number.');
      return;
    }
    if (!email.trim().includes('@')) {
      Alert.alert('Email required', 'Please enter a valid email address for login.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateStaff(editingId, {
          name,
          phone,
          email,
          staffType,
          skills: selectedSkills,
        });
        Alert.alert('Worker updated', `${name.trim()} has been saved.`);
      } else {
        await createStaff({
          name,
          phone,
          email,
          password,
          staffType,
          skills: selectedSkills,
        });
        Alert.alert('Worker added', `${name.trim()} has been added to the staff directory.`);
      }
      closeForm();
      staff.reload();
    } catch (err: any) {
      Alert.alert(
        editingId ? 'Could not update worker' : 'Could not add worker',
        err?.message ?? 'Database error. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveWorker = (member: TechnicianUser) => {
    Alert.alert(
      'Remove worker?',
      `${member.name} will be permanently removed from the staff list.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteStaff(member.id);
              staff.reload();
            } catch (err: any) {
              Alert.alert('Could not remove worker', err?.message ?? 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const handleToggle = async (memberId: string, currentVal: boolean) => {
    setUpdatingId(memberId);
    try {
      await updateStaffAvailability(memberId, !currentVal, currentUser?.id);
      staff.reload();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const activeJobsFor = (technicianId: string) =>
    (requests.data ?? []).filter(
      (r) =>
        r.assignedTechnicianId === technicianId &&
        (r.status === 'assigned' || r.status === 'in_progress'),
    ).length;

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

  const renderWorkerForm = () => (
    <Card style={styles.formCard}>
      <Text variant="heading" style={styles.formTitle}>
        {editingId ? 'Edit Worker' : 'Add New Worker'}
      </Text>

      {editingId ? (
        <View style={styles.formAvatarSection}>
          <Pressable
            onPress={handleFormPickAvatar}
            disabled={uploadingAvatar}
            style={styles.formAvatarWrap}
          >
            {uploadingAvatar ? (
              <View style={[styles.formAvatar, { backgroundColor: colors.surfaceElevated }]}>
                <ActivityIndicator size="small" color={colors.tint} />
              </View>
            ) : pendingAvatarUri || formAvatarUrl ? (
              <Image
                source={{ uri: pendingAvatarUri ?? formAvatarUrl }}
                style={styles.formAvatarImage}
              />
            ) : (
              <View
                style={[
                  styles.formAvatar,
                  { backgroundColor: colors.tint + '18', borderColor: colors.tint + '55' },
                ]}
              >
                <Text variant="heading" style={{ fontSize: 28, lineHeight: 32, color: colors.tint }}>
                  {staffInitials(name || 'W')}
                </Text>
              </View>
            )}
            <View style={[styles.formCameraBadge, { backgroundColor: colors.accent }]}>
              <Ionicons name="camera" size={14} color={colors.accentText} />
            </View>
          </Pressable>
          <View style={styles.formAvatarHint}>
            <Text variant="label">Profile photo</Text>
            <Text variant="caption" color="textSecondary">
              Tap to choose from gallery. Saves immediately.
            </Text>
          </View>
        </View>
      ) : null}

      <TextField
        label="Full Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Arun Kumar"
      />

      <TextField
        label="Phone Number"
        value={phone}
        onChangeText={setPhone}
        placeholder="+91 98470 12345"
        keyboardType="phone-pad"
      />

      <TextField
        label="Email (Login ID)"
        value={email}
        onChangeText={setEmail}
        placeholder="worker@maintex.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      {!editingId && (
        <TextField
          label="Login Password"
          value={password}
          onChangeText={setPassword}
          placeholder="maintex123"
          autoCapitalize="none"
        />
      )}

      <Text variant="label" color="textSecondary" style={styles.fieldLabel}>
        Worker Role
      </Text>
      <View style={styles.chipRow}>
        <Pressable
          onPress={() => setStaffType('technician')}
          style={chipStyle(staffType === 'technician')}
        >
          <Text variant="caption" style={chipText(staffType === 'technician')}>
            Technician
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setStaffType('helper')}
          style={chipStyle(staffType === 'helper')}
        >
          <Text variant="caption" style={chipText(staffType === 'helper')}>
            Helper
          </Text>
        </Pressable>
      </View>

      <Text variant="label" color="textSecondary" style={styles.fieldLabel}>
        Skills ({selectedSkills.length} selected)
      </Text>
      <View style={styles.chipRow}>
        {SKILL_OPTIONS.map((skill) => {
          const active = selectedSkills.includes(skill);
          return (
            <Pressable key={skill} onPress={() => toggleSkill(skill)} style={chipStyle(active)}>
              <Text variant="caption" style={chipText(active)}>
                {skill}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Button
        label={editingId ? 'Save Changes' : 'Save Worker'}
        onPress={handleSaveWorker}
        loading={saving}
        fullWidth
        style={{ marginTop: Spacing.sm }}
      />
    </Card>
  );

  return (
    <Screen
      title="Staff"
      subtitle="Technicians & helpers"
      onRefresh={() => {
        staff.reload();
        requests.reload();
      }}
      refreshing={staff.loading || requests.loading}
      headerRight={
        <Button
          label={showForm ? 'Close' : 'Add Worker'}
          size="sm"
          variant={showForm ? 'secondary' : 'primary'}
          onPress={() => (showForm ? closeForm() : openAddForm())}
        />
      }
    >
      {showForm && renderWorkerForm()}

      {staff.loading || !staff.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : staff.data.length === 0 ? (
        <EmptyState title="No staff yet" message="Tap Add Worker above to add technicians or helpers." />
      ) : (
        staff.data.map((member) => (
          <Card key={member.id} style={styles.memberCard}>
            <View style={styles.cardTop}>
              <Pressable
                style={styles.avatarTap}
                onPress={() => router.push(`/staff/${member.id}` as never)}
              >
                <StaffListAvatar member={member} />
              </Pressable>

              <Pressable
                style={styles.memberMain}
                onPress={() => router.push(`/staff/${member.id}` as never)}
              >
                <Text variant="heading">{member.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {member.staffType === 'technician' ? 'Technician' : 'Helper'} · {member.phone}
                </Text>
                {member.email ? (
                  <Text variant="caption" color="textSecondary" numberOfLines={1}>
                    {member.email}
                  </Text>
                ) : null}
                <View style={styles.chips}>
                  {member.skills.map((skill) => (
                    <Badge key={skill} label={skill} tone="muted" />
                  ))}
                </View>
                <Text variant="caption" color="textSecondary" style={{ marginTop: Spacing.xs }}>
                  {activeJobsFor(member.id)} active job(s) · Tap for attendance
                </Text>
              </Pressable>

              <View style={styles.switchWrap}>
                <Switch
                  value={member.available}
                  disabled={updatingId === member.id}
                  onValueChange={() => handleToggle(member.id, member.available)}
                  trackColor={{ false: colors.border, true: colors.statusSuccess + '80' }}
                  thumbColor={member.available ? colors.statusSuccess : colors.textSecondary}
                />
                <Badge
                  label={member.available ? 'Present' : 'Off-Duty'}
                  tone={member.available ? 'solid' : 'outline'}
                />
              </View>
            </View>

            <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
              <Button
                label="Edit"
                size="sm"
                variant="secondary"
                onPress={() => openEditForm(member)}
              />
              <Button
                label="Attendance"
                size="sm"
                variant="ghost"
                onPress={() => router.push(`/staff/${member.id}` as never)}
              />
              <Pressable
                onPress={() => handleRemoveWorker(member)}
                hitSlop={12}
                style={styles.removeBtn}
              >
                <Ionicons name="trash-outline" size={18} color={colors.statusDanger} />
              </Pressable>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  formCard: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  formTitle: { marginBottom: Spacing.xs },
  formAvatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  formAvatarWrap: {
    position: 'relative',
  },
  formAvatar: {
    width: FORM_AVATAR_SIZE,
    height: FORM_AVATAR_SIZE,
    borderRadius: FORM_AVATAR_SIZE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formAvatarImage: {
    width: FORM_AVATAR_SIZE,
    height: FORM_AVATAR_SIZE,
    borderRadius: FORM_AVATAR_SIZE / 2,
  },
  formCameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  formAvatarHint: {
    flex: 1,
    gap: 2,
  },
  fieldLabel: { marginTop: Spacing.xs },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  memberCard: { gap: Spacing.sm },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  avatarTap: {
    flexShrink: 0,
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarPlaceholder: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberMain: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  switchWrap: {
    alignItems: 'flex-end',
    gap: Spacing.xs,
    flexShrink: 0,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  removeBtn: {
    marginLeft: 'auto',
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  loader: { paddingVertical: Spacing.xxl },
});