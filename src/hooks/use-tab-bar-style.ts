import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

const TAB_BAR_BASE_HEIGHT = 56;

export function useTabBarStyle() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 6);

  return {
    backgroundColor: colors.tabBar,
    borderTopColor: colors.tabBarBorder,
    paddingTop: 6,
    paddingBottom: bottomInset,
    height: TAB_BAR_BASE_HEIGHT + bottomInset,
  };
}