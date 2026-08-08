import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { TextInputProps, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './Text';

interface TextFieldProps extends TextInputProps {
  label?: string;
  labelStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  inputBgColor?: string;
  inputBorderColor?: string;
  inputTextColor?: string;
}

export function TextField({
  label,
  style,
  labelStyle,
  containerStyle,
  inputBgColor,
  inputBorderColor,
  inputTextColor,
  placeholderTextColor,
  secureTextEntry,
  ...rest
}: TextFieldProps) {
  const { colors } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = secureTextEntry === true;

  const bg = inputBgColor || colors.surface;
  const border = inputBorderColor || colors.border;
  const textColor = inputTextColor || colors.text;
  const placeholderColor = placeholderTextColor || colors.textSecondary;

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label && (
        <Text variant="label" color="textSecondary" style={labelStyle}>
          {label}
        </Text>
      )}
      <View style={styles.inputRow}>
        <TextInput
          placeholderTextColor={placeholderColor}
          secureTextEntry={isPassword && !showPassword}
          style={[
            styles.input,
            isPassword && styles.inputWithToggle,
            {
              color: textColor,
              backgroundColor: bg,
              borderColor: border,
            },
            style,
          ]}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setShowPassword((v) => !v)}
            style={[styles.eyeBtn, { backgroundColor: bg, borderColor: border }]}
            hitSlop={8}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={placeholderColor}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: FontSize.md,
  },
  inputWithToggle: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRightWidth: 0,
  },
  eyeBtn: {
    borderWidth: 1,
    borderTopRightRadius: Radius.md,
    borderBottomRightRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
