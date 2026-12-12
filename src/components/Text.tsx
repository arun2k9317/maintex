import { Text as RNText } from 'react-native';
import type { TextProps as RNTextProps } from 'react-native';

import { FontSize, FontWeight, Fonts, LineHeight } from '@/constants/theme';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodySecondary'
  | 'label'
  | 'caption'
  | 'metadata'
  | 'mono';

interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: ThemeColor;
}

const VARIANTS: Record<
  Variant,
  { fontSize: number; fontWeight: '400' | '500' | '600' | '700'; lineHeight: number }
> = {
  display: { fontSize: FontSize.display, fontWeight: FontWeight.bold, lineHeight: LineHeight.display },
  title: { fontSize: FontSize.screen, fontWeight: FontWeight.bold, lineHeight: LineHeight.screen },
  heading: { fontSize: FontSize.section, fontWeight: FontWeight.semibold, lineHeight: LineHeight.section },
  subheading: {
    fontSize: FontSize.subsection,
    fontWeight: FontWeight.semibold,
    lineHeight: LineHeight.subsection,
  },
  body: { fontSize: FontSize.body, fontWeight: FontWeight.regular, lineHeight: LineHeight.body },
  bodySecondary: {
    fontSize: FontSize.bodySecondary,
    fontWeight: FontWeight.regular,
    lineHeight: LineHeight.bodySecondary,
  },
  label: { fontSize: FontSize.label, fontWeight: FontWeight.medium, lineHeight: LineHeight.label },
  caption: { fontSize: FontSize.caption, fontWeight: FontWeight.regular, lineHeight: LineHeight.caption },
  metadata: {
    fontSize: FontSize.metadata,
    fontWeight: FontWeight.medium,
    lineHeight: LineHeight.metadata,
  },
  mono: { fontSize: FontSize.bodySecondary, fontWeight: FontWeight.medium, lineHeight: LineHeight.bodySecondary },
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
          lineHeight: v.lineHeight,
          fontFamily: variant === 'mono' ? Fonts?.mono : Fonts?.sans,
        },
        style,
      ]}
      {...rest}
    />
  );
}