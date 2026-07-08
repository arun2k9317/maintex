import { Text as RNText } from 'react-native';
import type { TextProps as RNTextProps } from 'react-native';

import { FontSize, Fonts } from '@/constants/theme';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'label'
  | 'caption'
  | 'mono';

interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: ThemeColor;
}

const VARIANTS: Record<Variant, { fontSize: number; fontWeight: '400' | '500' | '600' | '700' }> = {
  display: { fontSize: FontSize.xxxl, fontWeight: '700' },
  title: { fontSize: FontSize.xl, fontWeight: '700' },
  heading: { fontSize: FontSize.lg, fontWeight: '600' },
  body: { fontSize: FontSize.md, fontWeight: '400' },
  label: { fontSize: FontSize.sm, fontWeight: '600' },
  caption: { fontSize: FontSize.xs, fontWeight: '500' },
  mono: { fontSize: FontSize.sm, fontWeight: '500' },
};

/** Themed text primitive. Defaults to body style in the primary text colour. */
export function Text({ variant = 'body', color = 'text', style, ...rest }: TextProps) {
  const { colors } = useTheme();
  const v = VARIANTS[variant];
  return (
    <RNText
      style={[
        {
          color: colors[color],
          fontSize: v.fontSize,
          fontWeight: v.fontWeight,
          fontFamily: variant === 'mono' ? Fonts?.mono : Fonts?.sans,
        },
        style,
      ]}
      {...rest}
    />
  );
}
