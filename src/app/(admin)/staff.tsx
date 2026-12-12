import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, View } from 'react-native';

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
  updateStaffAvailability,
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

export default function AdminStaff() {
  const staff = useAsync(() => listStaff(), []);
  const requests = useAsync(() => listRequests(), []);
  const router = useRouter();
  const { colors } = useTheme();
  const { user: currentUser } = useAuth();

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add Worker form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('maintex123');
  const [staffType, setStaffType] = useState<'technician' | 'helper'>('technician');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setPassword('maintex123');
    setStaffType('technician');
    setSelectedSkills([]);
  };

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const handleAddWorker = async () => {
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
      await createStaff({
        name,
        phone,
        email,
        password,
        staffType,
        skills: selectedSkills,
      });
      resetForm();
      setShowAddForm(false);
      staff.reload();
      Alert.alert('Worker Added', `${name.trim()} has been added to the staff directory.`);
    } catch (err: any) {
      Alert.alert('Could not add worker', err?.message ?? 'Database error. Please try again.');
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
          label={showAddForm ? 'Close' : 'Add Worker'}
          size="sm"
          variant={showAddForm ? 'secondary' : 'primary'}
          onPress={() => setShowAddForm((v) => !v)}
        />
      }
    >
      {/* ── Add Worker Form ───────────────────────── */}
      {showAddForm && (
        <Card style={styles.formCard}>
          <Text variant="heading" style={styles.formTitle}>Add New Worker</Text>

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

          <TextField
            label="Login Password"
            value={password}
            onChangeText={setPassword}
            placeholder="maintex123"
            autoCapitalize="none"
          />

          <Text variant="label" color="textSecondary" style={styles.fieldLabel}>
            Worker Role
          </Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setStaffType('technician')}
              style={chipStyle(staffType === 'technician')}
            >
              <Text variant="caption" style={chipText(staffType === 'technician')}>Technician</Text>
            </Pressable>
            <Pressable
              onPress={() => setStaffType('helper')}
              style={chipStyle(staffType === 'helper')}
            >
              <Text variant="caption" style={chipText(staffType === 'helper')}>Helper</Text>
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
                  <Text variant="caption" style={chipText(active)}>{skill}</Text>
                </Pressable>
              );
            })}
          </View>

          <Button
            label="Save Worker"
            onPress={handleAddWorker}
            loading={saving}
            fullWidth
            style={{ marginTop: Spacing.sm }}
          />
        </Card>
      )}

      {/* ── Staff List ────────────────────────────── */}
      {staff.loading || !staff.data ? (
        <ActivityIndicator style={styles.loader} />
      ) : staff.data.length === 0 ? (
        <EmptyState title="No staff yet" message="Tap Add Worker above to add technicians or helpers." />
      ) : (
        staff.data.map((member) => (
          <Card key={member.id}>
            <Pressable onPress={() => router.push(`/staff/${member.id}` as never)}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="heading">{member.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {member.staffType === 'technician' ? 'Technician' : 'Helper'} · {member.phone}
                </Text>
              </View>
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
            <View style={styles.chips}>
              {member.skills.map((skill) => (
                <Badge key={skill} label={skill} tone="muted" />
              ))}
            </View>
            <Text variant="caption" color="textSecondary" style={{ marginTop: Spacing.xs }}>
              {activeJobsFor(member.id)} active job(s) · Tap card to view attendance
            </Text>
            </Pressable>
            <View style={styles.footerRow}>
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
                <Text variant="caption" style={{ color: colors.statusDanger }}>
                  Remove
                </Text>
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
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    gap: Spacing.sm,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
  },
  loader: { paddingVertical: Spacing.xxl },
});
