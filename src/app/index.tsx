import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
  Image,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { Button, Text, TextField, ThemeToggle } from '@/components';
import { Palette, Radius, Spacing } from '@/constants/theme';
import { HOME_ROUTE, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ── Smooth Ambient Background Glow ───────────────────────────────────────────
function AmbientGlow({
  size,
  colors,
  top,
  left,
  duration = 6000,
}: {
  size: number;
  colors: [string, string];
  top: number;
  left: number;
  duration?: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [anim, duration]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.75],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.glowContainer,
        {
          width: size,
          height: size,
          top,
          left,
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0.3, y: 0.3 }}
        end={{ x: 0.8, y: 0.8 }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    </Animated.View>
  );
}

export default function LoginScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { login, isAuthenticating } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Load saved credentials on mount ────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('@maintex_remember');
        if (saved) {
          const { email: e, password: p } = JSON.parse(saved);
          setEmail(e || '');
          setPassword(p || '');
          setRememberMe(true);
        }
      } catch {}
    })();
  }, []);

  // ── Entrance & Pulse Animations ───────────────────────────────────────────
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.7)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const formTranslateY = useRef(new Animated.Value(30)).current;
  const formOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  // Smooth continuous pulse for outer concentric ring
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Logo pop-in
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(ringScale, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Text fade-in
    Animated.sequence([
      Animated.delay(300),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // 3. Form card slide-up
    Animated.sequence([
      Animated.delay(400),
      Animated.parallel([
        Animated.spring(formTranslateY, {
          toValue: 0,
          tension: 45,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(formOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // 4. Smooth continuous breathing pulse on concentric rings
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    const user = await login(email, password);
    if (!user) {
      setError('Invalid email or password. Please try again.');
      return;
    }

    // Persist or clear saved credentials
    try {
      if (rememberMe) {
        await AsyncStorage.setItem('@maintex_remember', JSON.stringify({ email, password }));
      } else {
        await AsyncStorage.removeItem('@maintex_remember');
      }
    } catch {}

    router.replace(HOME_ROUTE[user.role] as never);
  };

  // Dynamic theme values for background & elements
  const bgGradient: [string, string, string] = isDark
    ? [Palette.navy950, '#231C44', '#100C26']
    : ['#F7F6FB', '#EEEDF5', '#FBF0E2'];

  const ambientGlow1: [string, string] = isDark
    ? ['rgba(41, 121, 255, 0.22)', 'rgba(41, 121, 255, 0)']
    : ['rgba(41, 121, 255, 0.12)', 'rgba(41, 121, 255, 0)'];

  const ambientGlow2: [string, string] = isDark
    ? ['rgba(240, 195, 142, 0.18)', 'rgba(240, 195, 142, 0)']
    : ['rgba(240, 195, 142, 0.35)', 'rgba(240, 195, 142, 0)'];

  const ambientGlow3: [string, string] = isDark
    ? ['rgba(120, 90, 255, 0.20)', 'rgba(120, 90, 255, 0)']
    : ['rgba(160, 130, 255, 0.15)', 'rgba(160, 130, 255, 0)'];

  const ringBorderOuter = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(49, 44, 81, 0.12)';
  const ringBgOuter = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(49, 44, 81, 0.03)';
  const ringBorderMiddle = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(49, 44, 81, 0.18)';
  const ringBgMiddle = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(49, 44, 81, 0.05)';

  const appTitleColor = isDark ? Palette.white : Palette.navy900;
  const taglineColor = isDark ? 'rgba(255, 255, 255, 0.65)' : Palette.navy600;

  const cardBgWrapper = isDark ? 'rgba(32, 26, 68, 0.65)' : '#FFFFFF';
  const cardGradient: [string, string] = isDark
    ? ['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0.03)']
    : ['#FFFFFF', '#F9F8FD'];
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.20)' : Palette.navy200;
  const cardShadowColor = isDark ? '#000000' : Palette.navy900;
  const cardShadowOpacity = isDark ? 0.35 : 0.08;

  const signInLabelColor = isDark ? 'rgba(255, 255, 255, 0.60)' : Palette.navy600;
  const fieldLabelColor = isDark ? 'rgba(255, 255, 255, 0.85)' : Palette.navy900;

  const inputBg = isDark ? 'rgba(255, 255, 255, 0.07)' : Palette.navy50;
  const inputBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : Palette.navy200;
  const inputTextColor = isDark ? '#FFFFFF' : Palette.navy900;
  const inputPlaceholderColor = isDark ? 'rgba(255, 255, 255, 0.40)' : Palette.navy400;

  const footerTextColor = isDark ? 'rgba(255, 255, 255, 0.35)' : Palette.navy500;
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.12)' : Palette.navy200;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Background Gradient */}
      <LinearGradient
        colors={bgGradient}
        locations={[0, 0.6, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient background glows */}
      <AmbientGlow
        size={240}
        colors={ambientGlow1}
        top={-40}
        left={-50}
        duration={5000}
      />
      <AmbientGlow
        size={220}
        colors={ambientGlow2}
        top={60}
        left={SCREEN_W - 130}
        duration={6500}
      />
      <AmbientGlow
        size={250}
        colors={ambientGlow3}
        top={SCREEN_H - 240}
        left={SCREEN_W - 160}
        duration={7000}
      />

      <View style={styles.themeToggleWrap}>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>

          {/* ── Logo Header ──────────────────────────────────────────────── */}
          <View style={styles.brand}>
            <View style={styles.logoWrapper}>
              {/* Outer pulsing ring */}
              <Animated.View
                style={[
                  styles.outerRing,
                  {
                    borderColor: ringBorderOuter,
                    backgroundColor: ringBgOuter,
                    transform: [{ scale: pulseAnim }, { scale: ringScale }],
                    opacity: ringOpacity,
                  },
                ]}
              />

              {/* Middle ring */}
              <Animated.View
                style={[
                  styles.middleRing,
                  {
                    borderColor: ringBorderMiddle,
                    backgroundColor: ringBgMiddle,
                    transform: [{ scale: ringScale }],
                    opacity: ringOpacity,
                  },
                ]}
              />

              {/* White Logo Circle */}
              <Animated.View
                style={[
                  styles.logoCircle,
                  {
                    transform: [{ scale: logoScale }],
                    opacity: logoOpacity,
                  },
                ]}
              >
                <LinearGradient
                  colors={['#FFFFFF', '#F2F6FF']}
                  style={styles.logoCircleGradient}
                >
                  <Image
                    source={require('../../assets/images/m_icon_logo.png')}
                    style={styles.logoImage}
                    resizeMode="contain"
                  />
                </LinearGradient>
              </Animated.View>
            </View>

            {/* App name & tagline */}
            <Animated.View style={[styles.textWrapper, { opacity: textOpacity }]}>
              <Text variant="heading" style={[styles.appName, { color: appTitleColor }]}>
                maintex
              </Text>
              <Text variant="caption" style={[styles.tagline, { color: taglineColor }]}>
                Facility management, simplified.
              </Text>
            </Animated.View>
          </View>

          {/* ── Login Form Card (Light & Dark Theme Aware) ───────────────── */}
          <Animated.View
            style={[
              styles.formCardContainer,
              {
                transform: [{ translateY: formTranslateY }],
                opacity: formOpacity,
              },
            ]}
          >
            <View
              style={[
                styles.glassCardWrapper,
                {
                  backgroundColor: cardBgWrapper,
                  shadowColor: cardShadowColor,
                  shadowOpacity: cardShadowOpacity,
                },
              ]}
            >
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.glassCard, { borderColor: cardBorder }]}
              >
                {/* Top highlight line */}
                {isDark && <View style={styles.topHighlightLine} />}

                <Text variant="label" style={[styles.signInLabel, { color: signInLabelColor }]}>
                  SIGN IN TO YOUR ACCOUNT
                </Text>

                <TextField
                  label="Email"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                  labelStyle={{ ...styles.fieldLabel, color: fieldLabelColor }}
                  inputBgColor={inputBg}
                  inputBorderColor={inputBorder}
                  inputTextColor={inputTextColor}
                  placeholderTextColor={inputPlaceholderColor}
                />

                <TextField
                  label="Password"
                  placeholder="••••••••"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={handleLogin}
                  labelStyle={{ ...styles.fieldLabel, color: fieldLabelColor }}
                  inputBgColor={inputBg}
                  inputBorderColor={inputBorder}
                  inputTextColor={inputTextColor}
                  placeholderTextColor={inputPlaceholderColor}
                />

                {/* Remember Me Checkbox */}
                <Pressable
                  onPress={() => setRememberMe((v) => !v)}
                  style={styles.rememberRow}
                  hitSlop={8}
                >
                  <View
                    style={[
                      styles.checkbox,
                      { borderColor: inputBorder },
                      rememberMe && styles.checkboxChecked,
                    ]}
                  >
                    {rememberMe && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </View>
                  <Text variant="caption" style={{ color: fieldLabelColor }}>
                    Remember me
                  </Text>
                </Pressable>

                {error && (
                  <View style={styles.errorWrap}>
                    <Text variant="caption" style={styles.errorText}>
                      {error}
                    </Text>
                  </View>
                )}

                <Button
                  label="Sign in"
                  onPress={handleLogin}
                  loading={isAuthenticating}
                  fullWidth
                />

                <View style={styles.footerRow}>
                  <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />
                  <Text variant="caption" style={[styles.footerText, { color: footerTextColor }]}>
                    SECURE ENTERPRISE LOGIN
                  </Text>
                  <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />
                </View>
              </LinearGradient>
            </View>
          </Animated.View>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const LOGO_SIZE = 100;
const MIDDLE_RING = LOGO_SIZE + 24;
const OUTER_RING = LOGO_SIZE + 52;

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  themeToggleWrap: {
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    zIndex: 10,
  },

  glowContainer: {
    position: 'absolute',
    borderRadius: 999,
  },

  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    gap: Spacing.xxl,
  },

  // Brand / Logo Section
  brand: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrapper: {
    width: OUTER_RING,
    height: OUTER_RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: OUTER_RING,
    height: OUTER_RING,
    borderRadius: OUTER_RING / 2,
    borderWidth: 1.5,
  },
  middleRing: {
    position: 'absolute',
    width: MIDDLE_RING,
    height: MIDDLE_RING,
    borderRadius: MIDDLE_RING / 2,
    borderWidth: 1.5,
  },
  logoCircle: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    overflow: 'hidden',
    shadowColor: '#2979FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  logoCircleGradient: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: LOGO_SIZE * 0.7,
    height: LOGO_SIZE * 0.7,
  },
  textWrapper: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  appName: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 2,
  },
  tagline: {
    marginTop: 4,
    fontSize: 13,
    letterSpacing: 0.5,
  },

  // Glassmorphism Card
  formCardContainer: {
    width: '100%',
  },
  glassCardWrapper: {
    borderRadius: Radius.xl,
    shadowOffset: { width: 0, height: 14 },
    shadowRadius: 24,
    elevation: 12,
    overflow: 'hidden',
  },
  glassCard: {
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    padding: Spacing.xl,
    gap: Spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  topHighlightLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.40)',
  },
  signInLabel: {
    letterSpacing: 1.5,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: Spacing.xs,
    fontWeight: '600',
  },
  fieldLabel: {
    fontWeight: '600',
    fontSize: 13,
  },

  // Error
  errorWrap: {
    backgroundColor: 'rgba(235, 87, 87, 0.15)',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(235, 87, 87, 0.35)',
  },
  errorText: {
    color: '#E05252',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Remember Me
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#2979FF',
    borderColor: '#2979FF',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 16,
  },

  // Footer divider
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  footerText: {
    letterSpacing: 1,
    fontSize: 10,
    fontWeight: '600',
  },
});
