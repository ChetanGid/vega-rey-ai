import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import type { TypeVariant } from '@/theme/tokens';

type Tone = 'default' | 'muted' | 'faint' | 'accent' | 'danger' | 'onAccent';

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  tone?: Tone;
};

export function Text({ variant = 'body', tone = 'default', style, ...rest }: TextProps) {
  const { colors, type } = useTheme();

  const color: Record<Tone, string> = {
    default: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    accent: colors.accent,
    danger: colors.danger,
    onAccent: colors.accentFg,
  };

  return <RNText style={[type[variant] as TextStyle, { color: color[tone] }, style]} {...rest} />;
}
