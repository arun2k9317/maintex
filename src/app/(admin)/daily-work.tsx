import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Screen, Text, TextField } from '@/components';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listStaff } from '@/services/api';
import {
  SERVICE_CLIENT_TYPES,
  ServiceClient,
  ServiceClientType,
  clientTypeLabel,
  createServiceClient,
  listServiceClients,
} from '@/services/serviceClients';
import {
  DAILY_WORK_TYPES,
  DailyWorkInput,
  DailyWorkStatus,
  DailyWorkUpdate,
  createDailyWorkUpdate,
  deleteDailyWorkUpdate,
  listDailyWorkUpdates,
  markDailyWorkCompleted,
} from '@/services/dailyWork';
import { ddmmyyyyToIso, formatDateDDMMYYYY, todayDDMMYYYY } from '@/utils/date';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const parseAmount = (s: string): number => {
  const cleaned = s.replace(/,/g, '').trim();
  if (cleaned === '') return NaN;
  return Number(cleaned);
};

const formatCurrency = (n: number) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

type ClientMode = 'existing' | 'new';

interface FormState {
  workDate: string; // DD-MM-YYYY
  workType: string;
  clientMode: ClientMode;
  selectedClientId: string | null;
  newClientType: ServiceClientType;
  clientName: string;
  clientPhone: string;
  location: string;
  attendedStaff: string[]; // selected staff names
  amountWorker: string;
  amountCompany: string;
  workRemarks: string;
  workStatus: DailyWorkStatus;
  nextScheduledDay: string; // DD-MM-YYYY
}

const emptyForm = (): FormState => ({
  workDate: todayDDMMYYYY(),
  workType: DAILY_WORK_TYPES[0],
  clientMode: 'existing',
  selectedClientId: null,
  newClientType: 'individual',
  clientName: '',
  clientPhone: '',
  location: '',
  attendedStaff: [],
  amountWorker: '',
  amountCompany: '',
  workRemarks: '',
  workStatus: 'completed',
  nextScheduledDay: '',
});

type FormErrors = Partial<Record<keyof FormState, string>>;

const validate = (f: FormState): FormErrors => {
  const e: FormErrors = {};
  if (!ddmmyyyyToIso(f.workDate)) e.workDate = 'Use DD-MM-YYYY (e.g. 12-12-2026)';
  if (f.clientMode === 'existing' && !f.selectedClientId && f.clientName.trim().length < 2) {
    e.clientName = 'Select a client or switch to Add new client';
  }
  if (f.clientMode === 'new' && f.clientName.trim().length < 2) e.clientName = 'Client name is required';
  if (f.location.trim().length < 2) e.location = 'Location is required';
  if (f.attendedStaff.length === 0) e.attendedStaff = 'Select at least one staff member';
  const worker = parseAmount(f.amountWorker);
  if (!Number.isFinite(worker) || worker < 0) e.amountWorker = 'Enter a valid amount';
  const company = parseAmount(f.amountCompany);
  if (!Number.isFinite(company) || company < 0) e.amountCompany = 'Enter a valid amount';
  if (f.workStatus === 'ongoing') {
    if (!f.nextScheduledDay.trim()) e.nextScheduledDay = 'Next scheduled day is required';
    else if (!ddmmyyyyToIso(f.nextScheduledDay)) e.nextScheduledDay = 'Use DD-MM-YYYY (e.g. 14-12-2026)';
  }
  return e;
};

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

type StatusFilter = 'all' | DailyWorkStatus;

export default function DailyWorkScreen() {
  const { colors } = useTheme();
  const list = useAsync(() => listDailyWorkUpdates(), []);
  const staff = useAsync(() => listStaff(), []);
  const serviceClients = useAsync(() => listServiceClients(), []);

  const [showForm, setShowForm] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [savingNewClient, setSavingNewClient] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const items: DailyWorkUpdate[] = list.data ?? [];
  const staffList = staff.data ?? [];
  const clientList = serviceClients.data ?? [];

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clientList;
    return clientList.filter((c) => {
      const hay = `${c.name} ${c.location} ${c.phone ?? ''} ${clientTypeLabel(c.clientType)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [clientList, clientSearch]);

  const selectClient = (c: ServiceClient) => {
    setForm((prev) => ({
      ...prev,
      clientMode: 'existing',
      selectedClientId: c.id,
      clientName: c.name,
      clientPhone: c.phone ?? '',
      location: c.location,
    }));
    if (errors.clientName) setErrors((prev) => ({ ...prev, clientName: undefined }));
  };

  const handleSaveNewClientOnly = async () => {
    if (form.clientName.trim().length < 2 || form.location.trim().length < 2) {
      Alert.alert('Required fields', 'Enter client name and location before saving.');
      return;
    }
    setSavingNewClient(true);
    try {
      const created = await createServiceClient({
        clientType: form.newClientType,
        name: form.clientName,
        phone: form.clientPhone,
        location: form.location,
      });
      serviceClients.reload();
      selectClient(created);
      setForm((prev) => ({ ...prev, clientMode: 'existing' }));
      Alert.alert('Client saved', `${created.name} is ready to use for this work entry.`);
    } catch (err: any) {
      Alert.alert('Could not save client', err?.message ?? 'Ensure service_clients table exists in Supabase.');
    } finally {
      setSavingNewClient(false);
    }
  };

  const metrics = useMemo(() => {
    const completed = items.filter((i) => i.workStatus === 'completed').length;
    const ongoing = items.filter((i) => i.workStatus === 'ongoing').length;
    const paidWorkers = items.reduce((s, i) => s + i.amountPaidToWorker, 0);
    const companyAmt = items.reduce((s, i) => s + i.amountForCompany, 0);
    return { total: items.length, completed, ongoing, paidWorkers, companyAmt };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (typeFilter && i.workType !== typeFilter) return false;
      if (statusFilter !== 'all' && i.workStatus !== statusFilter) return false;
      if (q) {
        const hay = `${i.clientName} ${i.location} ${i.attendedStaff} ${i.workType} ${i.workRemarks ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, typeFilter, statusFilter]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleStaff = (name: string) => {
    setForm((prev) => {
      const exists = prev.attendedStaff.includes(name);
      const next = exists
        ? prev.attendedStaff.filter((s) => s !== name)
        : [...prev.attendedStaff, name];
      return { ...prev, attendedStaff: next };
    });
    if (errors.attendedStaff) setErrors((prev) => ({ ...prev, attendedStaff: undefined }));
  };

  const resetForm = () => {
    setForm(emptyForm());
    setErrors({});
  };

  const handleSave = async () => {
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    const isoWorkDate = ddmmyyyyToIso(form.workDate)!;
    const isoNextDay = form.workStatus === 'ongoing' ? ddmmyyyyToIso(form.nextScheduledDay) : null;

    let clientId = form.selectedClientId;
    if (form.clientMode === 'new' && !clientId) {
      try {
        const created = await createServiceClient({
          clientType: form.newClientType,
          name: form.clientName,
          phone: form.clientPhone,
          location: form.location,
        });
        clientId = created.id;
        serviceClients.reload();
      } catch (err: any) {
        Alert.alert('Could not create client', err?.message ?? 'Save the client first or check the database.');
        setSaving(false);
        return;
      }
    }

    const input: DailyWorkInput = {
      workDate: isoWorkDate,
      workType: form.workType,
      clientId,
      clientName: form.clientName,
      clientPhone: form.clientPhone,
      location: form.location,
      attendedStaff: form.attendedStaff.join(', '),
      amountPaidToWorker: parseAmount(form.amountWorker),
      amountForCompany: parseAmount(form.amountCompany),
      workRemarks: form.workRemarks,
      workStatus: form.workStatus,
      nextScheduledDay: isoNextDay,
    };

    setSaving(true);
    try {
      await createDailyWorkUpdate(input);
      resetForm();
      setShowForm(false);
      list.reload();
      Alert.alert('Saved', `${input.workType} work for ${input.clientName} recorded.`);
    } catch (err: any) {
      Alert.alert('Could not save', err?.message ?? 'Database error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkCompleted = (item: DailyWorkUpdate) => {
    Alert.alert('Mark as completed?', `${item.workType} - ${item.clientName}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          try {
            await markDailyWorkCompleted(item.id);
            list.reload();
          } catch (err: any) {
            Alert.alert('Update failed', err?.message ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  const handleDelete = (item: DailyWorkUpdate) => {
    Alert.alert('Delete record?', `${item.workType} - ${item.clientName} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDailyWorkUpdate(item.id);
            list.reload();
          } catch (err: any) {
            Alert.alert('Delete failed', err?.message ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  const handleRefresh = () => {
    list.reload();
    staff.reload();
    serviceClients.reload();
  };

  const statusColor = (s: DailyWorkStatus) => (s === 'completed' ? colors.statusSuccess : colors.statusWarning);

  const chipStyle = (active: boolean, activeColor: string = colors.accent) => [
    styles.chip,
    {
      borderColor: active ? activeColor : colors.border,
      backgroundColor: active ? activeColor : colors.surface,
    },
  ];

  const chipText = (active: boolean) => ({
    color: active ? colors.accentText : colors.textSecondary,
  });

  return (
    <Screen
      title="Daily Work"
      subtitle="Work done today · payouts · follow-ups"
      refreshing={list.loading}
      onRefresh={handleRefresh}
      headerRight={
        <Button
          label={showForm ? 'Close' : 'New Entry'}
          size="sm"
          variant={showForm ? 'secondary' : 'primary'}
          onPress={() => setShowForm((v) => !v)}
        />
      }
    >
      {/* ── Summary ───────────────────────────────── */}
      <View style={styles.statsGrid}>
        <Card style={styles.statTile}>
          <Text variant="caption" color="textSecondary">TOTAL WORKS</Text>
          <Text variant="heading">{metrics.total}</Text>
        </Card>
        <Card style={styles.statTile}>
          <Text variant="caption" color="textSecondary">COMPLETED</Text>
          <Text variant="heading" style={{ color: colors.statusSuccess }}>{metrics.completed}</Text>
        </Card>
        <Card style={styles.statTile}>
          <Text variant="caption" color="textSecondary">ONGOING</Text>
          <Text variant="heading" style={{ color: colors.statusWarning }}>{metrics.ongoing}</Text>
        </Card>
        <Card style={styles.statTile}>
          <Text variant="caption" color="textSecondary">PAID TO WORKERS</Text>
          <Text variant="heading">{formatCurrency(metrics.paidWorkers)}</Text>
        </Card>
        <Card style={styles.statTileWide}>
          <Text variant="caption" color="textSecondary">COMPANY AMOUNT</Text>
          <Text variant="heading" style={{ color: colors.tint }}>{formatCurrency(metrics.companyAmt)}</Text>
        </Card>
      </View>

      {/* ── Entry form ────────────────────────────── */}
      {showForm && (
        <Card style={styles.formCard}>
          <Text variant="heading" style={styles.sectionTitle}>Enter Daily Work Status</Text>

          <TextField
            label="Work Date (DD-MM-YYYY)"
            value={form.workDate}
            onChangeText={(v) => setField('workDate', v)}
            placeholder="12-12-2026"
            autoCapitalize="none"
          />
          {errors.workDate && <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.workDate}</Text>}

          <Text variant="label" color="textSecondary" style={styles.fieldLabel}>Work Done Type</Text>
          <View style={styles.chipRow}>
            {DAILY_WORK_TYPES.map((t) => {
              const active = form.workType === t;
              return (
                <Pressable key={t} onPress={() => setField('workType', t)} style={chipStyle(active)}>
                  <Text variant="caption" style={chipText(active)}>{t}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text variant="label" color="textSecondary" style={styles.fieldLabel}>Client</Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setField('clientMode', 'existing')}
              style={chipStyle(form.clientMode === 'existing')}
            >
              <Text variant="caption" style={chipText(form.clientMode === 'existing')}>Select existing</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setForm((prev) => ({
                  ...prev,
                  clientMode: 'new',
                  selectedClientId: null,
                }));
              }}
              style={chipStyle(form.clientMode === 'new')}
            >
              <Text variant="caption" style={chipText(form.clientMode === 'new')}>Add new client</Text>
            </Pressable>
          </View>

          {form.clientMode === 'existing' ? (
            <>
              <TextField
                placeholder="Search saved clients..."
                value={clientSearch}
                onChangeText={setClientSearch}
              />
              {serviceClients.loading ? (
                <ActivityIndicator size="small" />
              ) : filteredClients.length === 0 ? (
                <Text variant="caption" color="textSecondary">
                  No saved clients yet. Use Add new client or add from the Clients tab.
                </Text>
              ) : (
                <View style={styles.clientPickList}>
                  {filteredClients.slice(0, 8).map((c) => {
                    const selected = form.selectedClientId === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => selectClient(c)}
                        style={[
                          styles.clientPickRow,
                          {
                            borderColor: selected ? colors.accent : colors.border,
                            backgroundColor: selected ? colors.surfaceElevated : colors.surface,
                          },
                        ]}
                      >
                        <Text variant="caption" style={{ fontWeight: selected ? '700' : '500' }}>{c.name}</Text>
                        <Text variant="caption" color="textSecondary">
                          {clientTypeLabel(c.clientType)} · {c.location}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          ) : (
            <>
              <Text variant="label" color="textSecondary" style={styles.fieldLabel}>Client type</Text>
              <View style={styles.chipRow}>
                {SERVICE_CLIENT_TYPES.map((t) => {
                  const active = form.newClientType === t.value;
                  return (
                    <Pressable
                      key={t.value}
                      onPress={() => setField('newClientType', t.value)}
                      style={chipStyle(active)}
                    >
                      <Text variant="caption" style={chipText(active)}>{t.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Button
                label="Save client to directory"
                size="sm"
                variant="secondary"
                onPress={handleSaveNewClientOnly}
                loading={savingNewClient}
              />
            </>
          )}

          <TextField
            label="Client / property name"
            value={form.clientName}
            onChangeText={(v) => {
              setForm((prev) => ({ ...prev, clientName: v, selectedClientId: null }));
              if (errors.clientName) setErrors((prev) => ({ ...prev, clientName: undefined }));
            }}
            placeholder="e.g. Skyline Oasis Apartments"
          />
          {errors.clientName && <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.clientName}</Text>}

          <TextField
            label="Client Phone (optional)"
            value={form.clientPhone}
            onChangeText={(v) => setField('clientPhone', v)}
            placeholder="+91 98470 12345"
            keyboardType="phone-pad"
          />

          <TextField
            label="Location"
            value={form.location}
            onChangeText={(v) => setField('location', v)}
            placeholder="e.g. Kakkanad, Kochi"
          />
          {errors.location && <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.location}</Text>}

          <Text variant="label" color="textSecondary" style={styles.fieldLabel}>
            Attended Staff ({form.attendedStaff.length} selected)
          </Text>
          {staff.loading ? (
            <ActivityIndicator size="small" />
          ) : staffList.length === 0 ? (
            <Text variant="caption" color="textSecondary">
              No staff members found. Add staff in the Staff tab first.
            </Text>
          ) : (
            <View style={styles.chipRow}>
              {staffList.map((member) => {
                const selected = form.attendedStaff.includes(member.name);
                return (
                  <Pressable
                    key={member.id}
                    onPress={() => toggleStaff(member.name)}
                    style={[chipStyle(selected), styles.staffChip]}
                  >
                    {selected && (
                      <Ionicons name="checkmark" size={14} color={colors.accentText} />
                    )}
                    <Text variant="caption" style={chipText(selected)}>
                      {member.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {errors.attendedStaff && (
            <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.attendedStaff}</Text>
          )}

          <View style={styles.amountRow}>
            <View style={styles.flex}>
              <TextField
                label="Paid to Worker (₹)"
                value={form.amountWorker}
                onChangeText={(v) => setField('amountWorker', v)}
                keyboardType="numeric"
                placeholder="0"
              />
              {errors.amountWorker && <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.amountWorker}</Text>}
            </View>
            <View style={styles.flex}>
              <TextField
                label="For Company (₹)"
                value={form.amountCompany}
                onChangeText={(v) => setField('amountCompany', v)}
                keyboardType="numeric"
                placeholder="0"
              />
              {errors.amountCompany && <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.amountCompany}</Text>}
            </View>
          </View>

          <Text variant="label" color="textSecondary" style={styles.fieldLabel}>Work Status</Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setField('workStatus', 'completed')}
              style={chipStyle(form.workStatus === 'completed', colors.statusSuccess)}
            >
              <Text variant="caption" style={chipText(form.workStatus === 'completed')}>Completed</Text>
            </Pressable>
            <Pressable
              onPress={() => setField('workStatus', 'ongoing')}
              style={chipStyle(form.workStatus === 'ongoing', colors.statusWarning)}
            >
              <Text variant="caption" style={chipText(form.workStatus === 'ongoing')}>Ongoing (follow-up)</Text>
            </Pressable>
          </View>

          {form.workStatus === 'ongoing' && (
            <>
              <TextField
                label="Next Scheduled Day (DD-MM-YYYY)"
                value={form.nextScheduledDay}
                onChangeText={(v) => setField('nextScheduledDay', v)}
                placeholder="14-12-2026"
                autoCapitalize="none"
              />
              {errors.nextScheduledDay && (
                <Text variant="caption" style={{ color: colors.statusDanger }}>{errors.nextScheduledDay}</Text>
              )}
            </>
          )}

          <TextField
            label="Work Remarks"
            value={form.workRemarks}
            onChangeText={(v) => setField('workRemarks', v)}
            placeholder="Work done, parts replaced, pending items..."
            multiline
            numberOfLines={3}
            style={styles.multiline}
          />

          <Button label="Save Daily Work Update" onPress={handleSave} loading={saving} fullWidth />
        </Card>
      )}

      {/* ── Filters ───────────────────────────────── */}
      <TextField
        placeholder="Search client, location, staff, type..."
        value={search}
        onChangeText={setSearch}
        containerStyle={styles.searchWrap}
      />
      <View style={styles.chipRow}>
        <Pressable onPress={() => setTypeFilter(null)} style={chipStyle(typeFilter === null)}>
          <Text variant="caption" style={chipText(typeFilter === null)}>All types</Text>
        </Pressable>
        {DAILY_WORK_TYPES.map((t) => (
          <Pressable key={t} onPress={() => setTypeFilter(typeFilter === t ? null : t)} style={chipStyle(typeFilter === t)}>
            <Text variant="caption" style={chipText(typeFilter === t)}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.chipRow, styles.statusFilterRow]}>
        {(['all', 'completed', 'ongoing'] as StatusFilter[]).map((s) => {
          const active = statusFilter === s;
          const label = s === 'all' ? 'All status' : s === 'completed' ? 'Completed' : 'Ongoing';
          return (
            <Pressable key={s} onPress={() => setStatusFilter(s)} style={chipStyle(active)}>
              <Text variant="caption" style={chipText(active)}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* ── Records ───────────────────────────────── */}
      {list.loading && items.length === 0 ? (
        <ActivityIndicator style={styles.loader} />
      ) : list.error ? (
        <EmptyState title="Could not load daily work" message={list.error.message} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={items.length === 0 ? 'No daily work logged yet' : 'No records match'}
          message={items.length === 0 ? 'Tap New Entry to record today’s work.' : 'Try clearing the filters.'}
        />
      ) : (
        filtered.map((item) => (
          <Card key={item.id} style={styles.recordCard}>
            <View style={styles.recordHeader}>
              <View style={styles.flex}>
                <Text variant="body" style={{ fontWeight: '600' }}>{item.clientName}</Text>
                <Text variant="caption" color="textSecondary">{item.location}</Text>
              </View>
              <View style={[styles.statusPill, { borderColor: statusColor(item.workStatus) }]}>
                <Text variant="caption" style={{ color: statusColor(item.workStatus) }}>
                  {item.workStatus.toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <Ionicons name="construct-outline" size={14} color={colors.textSecondary} />
              <Text variant="caption" color="textSecondary">
                {item.workType} · {formatDateDDMMYYYY(item.workDate)}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
              <Text variant="caption" color="textSecondary">{item.attendedStaff}</Text>
            </View>

            <View style={[styles.amountsRow, { borderTopColor: colors.border }]}>
              <View>
                <Text variant="caption" color="textSecondary">Worker paid</Text>
                <Text variant="label">{formatCurrency(item.amountPaidToWorker)}</Text>
              </View>
              <View>
                <Text variant="caption" color="textSecondary">Company</Text>
                <Text variant="label" style={{ color: colors.tint }}>{formatCurrency(item.amountForCompany)}</Text>
              </View>
            </View>

            {item.workStatus === 'ongoing' && item.nextScheduledDay && (
              <View style={styles.metaRow}>
                <Ionicons name="calendar-outline" size={14} color={colors.statusWarning} />
                <Text variant="caption" style={{ color: colors.statusWarning }}>
                  Next visit: {formatDateDDMMYYYY(item.nextScheduledDay)}
                </Text>
              </View>
            )}

            {!!item.workRemarks && (
              <Text variant="caption" color="textSecondary" style={styles.remarks}>
                {item.workRemarks}
              </Text>
            )}

            <View style={styles.actionsRow}>
              {item.workStatus === 'ongoing' && (
                <Button label="Mark completed" size="sm" variant="secondary" onPress={() => handleMarkCompleted(item)} />
              )}
              <Pressable onPress={() => handleDelete(item)} hitSlop={8} style={styles.deleteBtn}>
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
  flex: { flex: 1 },
  loader: { paddingVertical: Spacing.xxl },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  statTile: {
    flexBasis: '48%',
    flexGrow: 1,
    padding: Spacing.md,
    gap: 2,
  },
  statTileWide: {
    flexBasis: '100%',
    padding: Spacing.md,
    gap: 2,
  },

  formCard: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  sectionTitle: { marginBottom: Spacing.xs },
  fieldLabel: { marginTop: Spacing.xs },
  amountRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  statusFilterRow: { marginTop: Spacing.xs },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  staffChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  searchWrap: { marginTop: Spacing.md },

  recordCard: {
    padding: Spacing.md,
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  remarks: { marginTop: Spacing.xs },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  deleteBtn: { padding: Spacing.xs },
  clientPickList: { gap: Spacing.xs, marginBottom: Spacing.xs },
  clientPickRow: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: 2,
  },
});
