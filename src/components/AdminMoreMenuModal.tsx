import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './Text';

export type AdminMoreMenuRoute = 'services' | 'clients' | 'communities';

const MENU_ITEMS: {
  route: AdminMoreMenuRoute;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    route: 'services',
    title: 'Services',
    subtitle: 'Requests, assignments & AMC',
    icon: 'construct-outline',
  },
  {
    route: 'clients',
    title: 'Clients',
    subtitle: 'Homes, offices, sites & accounts',
    icon: 'person-outline',
  },
  {
    route: 'communities',
    title: 'Communities',
    subtitle: 'Properties & resident blocks',
    icon: 'business-outline',
  },
];

export interface AdminMoreMenuModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (route: AdminMoreMenuRoute) => void;
}

export function AdminMoreMenuModal({ visible, onClose, onSelect }: AdminMoreMenuModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Spacing.xl + Math.max(insets.bottom, Spacing.sm),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <Text variant="title">More</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close menu">
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>
          {MENU_ITEMS.map((item) => (
            <Pressable
              key={item.route}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.backgroundMuted },
              ]}
              onPress={() => onSelect(item.route)}
            >
              <View style={[styles.iconWrap, { backgroundColor: colors.backgroundMuted }]}>
                <Ionicons name={item.icon} size={22} color={colors.tint} />
              </View>
              <View style={styles.rowText}>
                <Text variant="label">{item.title}</Text>
                <Text variant="caption" color="textSecondary">
                  {item.subtitle}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
});