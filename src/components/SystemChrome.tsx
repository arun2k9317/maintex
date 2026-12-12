import { NavigationBar } from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** Keeps Android system chrome (root + nav bar buttons) aligned with Royal Plum theme. */
export function SystemChrome() {
  const { colors, isDark } = useTheme();
  const navButtonStyle = isDark ? 'light' : 'dark';

  useEffect(() => {
    const chromeColor = Platform.OS === 'android' ? colors.tabBar : colors.background;
    SystemUI.setBackgroundColorAsync(chromeColor).catch(() => {});
    if (Platform.OS === 'android') {
      NavigationBar.setStyle(navButtonStyle);
    }
  }, [colors.background, colors.tabBar, isDark, navButtonStyle]);

  if (Platform.OS !== 'android') {
    return null;
  }

  return <NavigationBar style={navButtonStyle} />;
}