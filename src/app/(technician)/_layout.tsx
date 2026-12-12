import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useTabBarStyle } from '@/hooks/use-tab-bar-style';
import { useTheme } from '@/hooks/use-theme';

export default function TechnicianLayout() {
  const { colors } = useTheme();
  const tabBarStyle = useTabBarStyle();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabBarLabelInactive,
        tabBarStyle,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Today',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="today-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'All Tasks',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="checkbox-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
