import { Ionicons } from '@expo/vector-icons';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { AdminMoreMenuModal, type AdminMoreMenuRoute } from '@/components/AdminMoreMenuModal';
import { useTheme } from '@/hooks/use-theme';

const MORE_ROUTES = ['services', 'clients', 'communities'] as const;

function MoreTabBarButton({
  onOpenMenu,
  children,
  style,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  testID,
}: {
  onOpenMenu: () => void;
  children?: ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: PressableProps['accessibilityLabel'];
  accessibilityRole?: PressableProps['accessibilityRole'];
  accessibilityState?: PressableProps['accessibilityState'];
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onOpenMenu}
      style={style}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      testID={testID}
    >
      {children}
    </Pressable>
  );
}

export default function AdminLayout() {
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const moreSectionActive = MORE_ROUTES.some((segment) => pathname.includes(segment));

  const openMoreScreen = (route: AdminMoreMenuRoute) => {
    setMoreOpen(false);
    router.push(`/(admin)/${route}` as never);
  };

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.tabActive,
          tabBarInactiveTintColor: colors.tabBarLabelInactive,
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.tabBarBorder,
          },
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'Overview',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="grid-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="staff"
          options={{
            title: 'Staff',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="people-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="daily-work"
          options={{
            title: 'Daily Work',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="clipboard-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: 'Reports',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="bar-chart-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: 'More',
            tabBarIcon: ({ size, focused }) => (
              <Ionicons
                name="ellipsis-horizontal-circle-outline"
                color={focused || moreSectionActive ? colors.tabActive : colors.tabBarLabelInactive}
                size={size}
              />
            ),
            tabBarLabelStyle: {
              color: moreSectionActive ? colors.tabActive : colors.tabBarLabelInactive,
            },
            tabBarButton: (props) => (
              <MoreTabBarButton {...props} onOpenMenu={() => setMoreOpen(true)} />
            ),
          }}
        />
        <Tabs.Screen name="services" options={{ href: null }} />
        <Tabs.Screen name="clients" options={{ href: null }} />
        <Tabs.Screen name="communities" options={{ href: null }} />
      </Tabs>
      <AdminMoreMenuModal
        visible={moreOpen}
        onClose={() => setMoreOpen(false)}
        onSelect={openMoreScreen}
      />
    </>
  );
}