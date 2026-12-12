import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { Badge, Card, ConfirmationModal, EmptyState, RequestCard, Screen, Text } from '@/components';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import {
  getUserById,
  getStaffAttendanceLogs,
  listRequests,
  updateStaffAvailability,
  uploadStaffAvatar,
} from '@/services/api';
import type { AttendanceLog } from '@/types';

export default function StaffDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { user: currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState<'attendance' | 'jobs'>('attendance');
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [updating, setUpdating] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [targetValue, setTargetValue] = useState(false);

  // Calendar month state (defaults to current date)
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const staffAsync = useAsync(() => getUserById(id), [id]);
  const attendanceAsync = useAsync(() => getStaffAttendanceLogs(id), [id]);
  const requestsAsync = useAsync(() => listRequests({ assignedTechnicianId: id }), [id]);

  const staffMember = staffAsync.data as any;
  const isAvailable = staffMember?.available ?? false;

  const handlePickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        setUploadingAvatar(true);
        await uploadStaffAvatar(id, result.assets[0].uri);
        staffAsync.reload();
      }
    } catch (err) {
      console.error('Failed to upload avatar:', err);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const requestToggleAvailability = (newValue: boolean) => {
    setTargetValue(newValue);
    setShowConfirm(true);
  };

  const confirmToggleAvailability = async () => {
    if (!id || updating) return;
    setUpdating(true);
    try {
      await updateStaffAvailability(id, targetValue, currentUser?.id);
      staffAsync.reload();
      attendanceAsync.reload();
    } catch (err) {
      console.error('Failed to update availability:', err);
    } finally {
      setUpdating(false);
      setShowConfirm(false);
    }
  };

  if (staffAsync.loading || !staffMember) {
    return (
      <Screen title="Staff Details">
        <ActivityIndicator style={styles.loader} />
      </Screen>
    );
  }

  const attendanceData = attendanceAsync.data;
  const jobs = requestsAsync.data ?? [];

  // Calendar calculations
  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth(); // 0-indexed
  const monthName = currentMonthDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentMonthDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonthDate(new Date(year, month + 1, 1));
  };

  const findLogForDate = (dateString: string): AttendanceLog | undefined => {
    return attendanceData?.logs.find((l) => l.date === dateString);
  };

  const selectedLog = findLogForDate(selectedDateStr);

  return (
    <Screen
      title={staffMember.name}
      subtitle={`${staffMember.role === 'technician' ? 'Technician' : 'Staff'} · ${staffMember.phone}`}
      onRefresh={() => {
        staffAsync.reload();
        attendanceAsync.reload();
        requestsAsync.reload();
      }}
      refreshing={staffAsync.loading || attendanceAsync.loading || requestsAsync.loading}
    >
      {/* ── Profile Header ────────────────────────────────────── */}
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Pressable onPress={handlePickAvatar} style={styles.avatarWrap}>
            {uploadingAvatar ? (
              <View style={[styles.avatar, { backgroundColor: colors.surfaceElevated }]}>
                <ActivityIndicator size="small" color={colors.tint} />
              </View>
            ) : staffMember.avatarUrl ? (
              <Image source={{ uri: staffMember.avatarUrl }} style={styles.profileAvatarImg} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: colors.tint + '20', borderColor: colors.tint }]}>
                <Text variant="heading" style={{ color: colors.tint, fontSize: 18 }}>
                  {staffMember.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={[styles.cameraBadge, { backgroundColor: colors.tint }]}>
              <Ionicons name="camera" size={12} color="#FFF" />
            </View>
          </Pressable>
          <View style={styles.flex}>
            <Text variant="heading">{staffMember.name}</Text>
            <Text variant="caption" color="textSecondary">
              {staffMember.email}
            </Text>
            <View style={styles.skillsRow}>
              {((staffMember?.skills as string[]) || []).map((skill: string) => (
                <Badge key={skill} label={skill} tone="muted" />
              ))}
            </View>
          </View>
        </View>

        {/* Status Switcher Box */}
        <View style={[styles.switchCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <View style={styles.switchContent}>
            <Ionicons
              name={isAvailable ? 'checkmark-circle' : 'moon'}
              size={24}
              color={isAvailable ? colors.statusSuccess : colors.statusDanger}
            />
            <View style={styles.flex}>
              <Text variant="label" style={{ fontSize: 15, fontWeight: '700' }}>
                {isAvailable ? 'Status: On-Duty (Present)' : 'Status: Off-Duty (Absent)'}
              </Text>
              <Text variant="caption" color="textSecondary">
                {currentUser?.role === 'admin'
                  ? 'Admin Override: Toggle status for technician'
                  : 'Tap switch to update your work status'}
              </Text>
            </View>
            {updating ? (
              <ActivityIndicator size="small" color={colors.tint} />
            ) : (
              <Switch
                value={isAvailable}
                onValueChange={requestToggleAvailability}
                trackColor={{ false: colors.border, true: colors.statusSuccess + '80' }}
                thumbColor={isAvailable ? colors.statusSuccess : colors.textSecondary}
              />
            )}
          </View>
        </View>
      </Card>

      {/* ── Attendance Stats Grid ────────────────────────────── */}
      {attendanceData && (
        <View style={styles.statsGrid}>
          <View style={[styles.statItem, { backgroundColor: colors.surfaceElevated }]}>
            <Text variant="caption" color="textSecondary">
              ATTENDANCE RATE
            </Text>
            <Text variant="display" style={{ fontSize: 22, color: colors.tint }}>
              {attendanceData.attendanceRate}%
            </Text>
          </View>

          <View style={[styles.statItem, { backgroundColor: colors.surfaceElevated }]}>
            <Text variant="caption" color="textSecondary">
              DAYS PRESENT
            </Text>
            <Text variant="display" style={{ fontSize: 22, color: colors.statusSuccess }}>
              {attendanceData.presentDays}
            </Text>
          </View>

          <View style={[styles.statItem, { backgroundColor: colors.surfaceElevated }]}>
            <Text variant="caption" color="textSecondary">
              OFF-DUTY DAYS
            </Text>
            <Text variant="display" style={{ fontSize: 22, color: colors.statusDanger }}>
              {attendanceData.offDays}
            </Text>
          </View>
        </View>
      )}

      {/* ── Segmented Control Tabs (Attendance vs Jobs) ──────────────── */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surfaceElevated }]}>
        <Pressable
          onPress={() => setActiveTab('attendance')}
          style={[styles.tabItem, activeTab === 'attendance' && [styles.tabActive, { backgroundColor: colors.surface }]]}
        >
          <Text
            variant="label"
            style={activeTab === 'attendance' ? { color: colors.text } : { color: colors.textSecondary }}
          >
            Attendance Calendar & History
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('jobs')}
          style={[styles.tabItem, activeTab === 'jobs' && [styles.tabActive, { backgroundColor: colors.surface }]]}
        >
          <Text
            variant="label"
            style={activeTab === 'jobs' ? { color: colors.text } : { color: colors.textSecondary }}
          >
            Assigned Jobs ({jobs.length})
          </Text>
        </Pressable>
      </View>

      {/* ── Tab Contents ─────────────────────────────────────── */}
      {activeTab === 'attendance' ? (
        attendanceAsync.loading ? (
          <ActivityIndicator style={styles.loader} />
        ) : (
          <View style={{ gap: Spacing.md }}>
            {/* View Mode Toggle (Calendar vs List) */}
            <View style={styles.viewModeWrap}>
              <Pressable
                onPress={() => setViewMode('calendar')}
                style={[
                  styles.viewModeBtn,
                  viewMode === 'calendar' && { backgroundColor: colors.tint, borderColor: colors.tint },
                ]}
              >
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color={viewMode === 'calendar' ? colors.onPrimary : colors.textSecondary}
                />
                <Text
                  variant="label"
                  style={{
                    color: viewMode === 'calendar' ? colors.onPrimary : colors.textSecondary,
                    fontSize: 13,
                  }}
                >
                  Calendar View
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setViewMode('list')}
                style={[
                  styles.viewModeBtn,
                  viewMode === 'list' && { backgroundColor: colors.tint, borderColor: colors.tint },
                ]}
              >
                <Ionicons
                  name="list-outline"
                  size={16}
                  color={viewMode === 'list' ? colors.onPrimary : colors.textSecondary}
                />
                <Text
                  variant="label"
                  style={{
                    color: viewMode === 'list' ? colors.onPrimary : colors.textSecondary,
                    fontSize: 13,
                  }}
                >
                  List History
                </Text>
              </Pressable>
            </View>

            {/* ── CALENDAR VIEW ──────────────────────────────────── */}
            {viewMode === 'calendar' ? (
              <Card style={{ gap: Spacing.md }}>
                {/* Calendar Month Header */}
                <View style={styles.calendarHeader}>
                  <Pressable onPress={handlePrevMonth} style={styles.navBtn}>
                    <Ionicons name="chevron-back" size={20} color={colors.text} />
                  </Pressable>
                  <Text variant="heading" style={{ fontSize: 16 }}>
                    {monthName}
                  </Text>
                  <Pressable onPress={handleNextMonth} style={styles.navBtn}>
                    <Ionicons name="chevron-forward" size={20} color={colors.text} />
                  </Pressable>
                </View>

                {/* Legend */}
                <View style={styles.legendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.statusSuccess }]} />
                    <Text variant="caption" color="textSecondary">Present</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.statusDanger }]} />
                    <Text variant="caption" color="textSecondary">Off Duty</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.border }]} />
                    <Text variant="caption" color="textSecondary">Unmarked</Text>
                  </View>
                </View>

                {/* Weekdays Row Header */}
                <View style={styles.weekdaysRow}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <Text key={day} variant="caption" color="textSecondary" style={styles.weekdayText}>
                      {day}
                    </Text>
                  ))}
                </View>

                {/* Days Grid */}
                <View style={styles.calendarGrid}>
                  {/* Empty offsets */}
                  {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                    <View key={`empty-${i}`} style={styles.dayCellEmpty} />
                  ))}

                  {/* Month days 1 to daysInMonth */}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const dayNum = i + 1;
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                    const log = findLogForDate(dateStr);
                    const isSelected = selectedDateStr === dateStr;

                    let bg = colors.surfaceElevated;
                    let textColor = colors.text;
                    let indicatorColor: string | null = null;

                    if (log?.status === 'present') {
                      indicatorColor = colors.statusSuccess;
                    } else if (log?.status === 'off_duty') {
                      indicatorColor = colors.statusDanger;
                    }

                    return (
                      <Pressable
                        key={dateStr}
                        onPress={() => setSelectedDateStr(dateStr)}
                        style={[
                          styles.dayCell,
                          { backgroundColor: bg },
                          isSelected && { borderWidth: 2, borderColor: colors.tint },
                        ]}
                      >
                        <Text
                          variant="label"
                          style={{
                            fontSize: 13,
                            color: textColor,
                            fontWeight: isSelected ? '700' : '400',
                          }}
                        >
                          {dayNum}
                        </Text>
                        {indicatorColor && (
                          <View style={[styles.dayIndicator, { backgroundColor: indicatorColor }]} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                {/* Selected Date Details Card */}
                {selectedDateStr && (
                  <View style={[styles.dateDetailCard, { backgroundColor: colors.backgroundMuted }]}>
                    <View style={styles.dateDetailRow}>
                      <Ionicons name="calendar-outline" size={18} color={colors.tint} />
                      <Text variant="body" style={{ fontWeight: '600' }}>
                        Date: {selectedDateStr}
                      </Text>
                    </View>
                    {selectedLog ? (
                      <View style={styles.dateDetailStatus}>
                        <Badge
                          label={selectedLog.status === 'present' ? 'Present' : 'Off Duty'}
                          tone={selectedLog.status === 'present' ? 'solid' : 'coral'}
                        />
                        <Text variant="caption" color="textSecondary">
                          Logged: {new Date(selectedLog.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                    ) : (
                      <Text variant="caption" color="textSecondary">
                        No check-in log recorded for this date.
                      </Text>
                    )}
                  </View>
                )}
              </Card>
            ) : (
              /* ── LIST VIEW ────────────────────────────────────── */
              !attendanceData || attendanceData.logs.length === 0 ? (
                <EmptyState title="No attendance logs" message="No check-in history recorded yet." />
              ) : (
                <Card style={{ gap: 0 }}>
                  {attendanceData.logs.map((log, idx) => (
                    <View
                      key={log.id || idx}
                      style={[
                        styles.logRow,
                        idx < attendanceData.logs.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.logLeft}>
                        <Ionicons
                          name={log.status === 'present' ? 'calendar-clear-outline' : 'moon-outline'}
                          size={18}
                          color={log.status === 'present' ? colors.statusSuccess : colors.statusDanger}
                        />
                        <View>
                          <Text variant="body" style={{ fontWeight: '600' }}>
                            {log.date}
                          </Text>
                          <Text variant="caption" color="textSecondary">
                            {log.status === 'present' ? 'Full Day Present' : 'Off Duty'}
                          </Text>
                        </View>
                      </View>
                      <Badge
                        label={log.status === 'present' ? 'Present' : 'Off Duty'}
                        tone={log.status === 'present' ? 'solid' : 'coral'}
                      />
                    </View>
                  ))}
                </Card>
              )
            )}
          </View>
        )
      ) : (
        requestsAsync.loading ? (
          <ActivityIndicator style={styles.loader} />
        ) : jobs.length === 0 ? (
          <EmptyState title="No assigned jobs" message="This staff member has no assigned requests." />
        ) : (
          <>
            {jobs.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                showProperty
                onPress={() => router.push(`/request/${request.id}` as never)}
              />
            ))}
          </>
        )
      )}

      {/* ── Reusable Confirmation Modal ───────────────────────── */}
      <ConfirmationModal
        visible={showConfirm}
        title={targetValue ? 'Confirm Present Status' : 'Confirm Off-Duty Status'}
        message={`Are you sure you want to change work status for ${staffMember.name} to ${
          targetValue ? 'On-Duty (Present)' : 'Off-Duty (Absent)'
        }?`}
        variant={targetValue ? 'success' : 'danger'}
        confirmLabel={targetValue ? 'Mark Present' : 'Mark Off-Duty'}
        subtitleBadge={staffMember.name}
        notice={
          currentUser?.role === 'admin'
            ? 'Admin Override: This availability update will be recorded in the staff attendance logs under your admin account.'
            : 'Staff Update: Your availability status will be logged in the system.'
        }
        loading={updating}
        onConfirm={confirmToggleAvailability}
        onCancel={() => setShowConfirm(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: Spacing.xxl },
  profileCard: { gap: Spacing.md },
  profileRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  flex: { flex: 1, gap: 2 },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginTop: Spacing.xs },
  switchCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: Spacing.xs,
  },
  switchContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  statItem: { flex: 1, padding: Spacing.md, borderRadius: Radius.md, gap: 4 },
  tabContainer: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  tabItem: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  tabActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  viewModeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  viewModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  navBtn: {
    padding: Spacing.xs,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CCC',
    paddingBottom: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  weekdayText: {
    width: 36,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 12,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
  },
  dayCellEmpty: {
    width: '14.28%',
    height: 40,
  },
  dayCell: {
    width: '14.28%',
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dateDetailCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  dateDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dateDetailStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  logLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
