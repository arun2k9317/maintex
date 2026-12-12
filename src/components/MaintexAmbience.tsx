import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

interface MaintexAmbienceProps {
  style?: StyleProp<ViewStyle>;
}

/** Login-screen gradient + soft plum/champagne glows (static, for in-app headers). */
export function MaintexAmbience({ style }: MaintexAmbienceProps) {
  const { colors, isDark } = useTheme();

  const bgGradient: [string, string, string] = [
    colors.background,
    colors.backgroundMuted,
    isDark ? colors.surface : colors.accentMuted,
  ];

  return (
    <View style={[styles.root, style]} pointerEvents="none">
      <LinearGradient colors={bgGradient} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={[styles.glow, styles.glowLeft, { backgroundColor: `${colors.primary}20` }]} />
      <View style={[styles.glow, styles.glowRight, { backgroundColor: `${colors.accent}30` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    opacity: 0.9,
  },
  glowLeft: {
    top: -72,
    left: -64,
  },
  glowRight: {
    top: -24,
    right: -72,
  },
});