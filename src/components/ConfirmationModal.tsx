import { Modal, Pressable, StyleSheet, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Button } from './Button';
import { Text } from './Text';

export type ConfirmationVariant = 'success' | 'danger' | 'warning' | 'info' | 'primary';

export interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  /** Optional custom Ionicons icon name. If omitted, chosen automatically by variant. */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Color theme variant governing icons & primary button tone. */
  variant?: ConfirmationVariant;
  /** Custom label for the primary confirmation button. */
  confirmLabel?: string;
  /** Custom label for the cancel button. Defaults to 'Cancel'. */
  cancelLabel?: string;
  /** Optional highlighted badge text (e.g., Staff Name, Request ID, or Target Item). */
  subtitleBadge?: string;
  /** Optional notice box at bottom (e.g., Admin override notice or warning). */
  notice?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationModal({
  visible,
  title,
  message,
  icon,
  variant = 'primary',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  subtitleBadge,
  notice,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  const { colors } = useTheme();

  // Determine color and default icon based on variant
  const variantConfig: Record<ConfirmationVariant, { color: string; defaultIcon: keyof typeof Ionicons.glyphMap }> = {
    success: { color: colors.statusSuccess, defaultIcon: 'checkmark-circle' },
    danger: { color: colors.statusDanger, defaultIcon: 'close-circle' },
    warning: { color: colors.statusWarning, defaultIcon: 'alert-circle' },
    info: { color: colors.statusInfo, defaultIcon: 'information-circle' },
    primary: { color: colors.tint, defaultIcon: 'help-circle' },
  };

  const currentConfig = variantConfig[variant] || variantConfig.primary;
  const accentColor = currentConfig.color;
  const activeIcon = icon || currentConfig.defaultIcon;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onCancel}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={loading ? undefined : onCancel}
      >
        <Pressable
          style={[
            styles.modalCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header Icon Badge */}
          <View style={[styles.iconBadge, { backgroundColor: accentColor + '18', borderColor: accentColor }]}>
            <Ionicons name={activeIcon} size={32} color={accentColor} />
          </View>

          {/* Title & Body */}
          <Text variant="heading" style={styles.title}>
            {title}
          </Text>

          {subtitleBadge && (
            <View style={[styles.badgeContainer, { backgroundColor: colors.backgroundMuted }]}>
              <Ionicons name="person-outline" size={14} color={colors.textSecondary} />
              <Text variant="label" style={{ fontSize: 13, fontWeight: '600' }}>
                {subtitleBadge}
              </Text>
            </View>
          )}

          <Text variant="body" color="textSecondary" style={styles.message}>
            {message}
          </Text>

          {notice && (
            <View style={[styles.noticeBox, { backgroundColor: accentColor + '12', borderColor: accentColor + '30' }]}>
              <Ionicons name="shield-checkmark-outline" size={16} color={accentColor} />
              <Text variant="caption" style={{ color: accentColor, flex: 1, lineHeight: 16 }}>
                {notice}
              </Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            <Button
              label={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              disabled={loading}
              style={{ flex: 1 }}
            />
            <Pressable
              onPress={onConfirm}
              disabled={loading}
              style={({ pressed }) => [
                styles.confirmBtn,
                { backgroundColor: accentColor },
                (pressed || loading) && { opacity: 0.8 },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <Text variant="label" style={{ color: colors.onPrimary, fontWeight: '700' }}>
                  {confirmLabel}
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    gap: Spacing.sm,
    shadowColor: '#302744',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    textAlign: 'center',
    fontSize: 18,
    lineHeight: 22,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: 4,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
  },
  message: {
    textAlign: 'center',
    lineHeight: 20,
    marginVertical: 4,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignSelf: 'stretch',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
    alignSelf: 'stretch',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
