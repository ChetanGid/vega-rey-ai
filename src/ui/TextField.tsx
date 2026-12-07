import React from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { noFocusRing } from './noFocusRing';

export type TextFieldProps = TextInputProps & {
  left?: React.ReactNode;
};

export function TextField({ left, style, ...rest }: TextFieldProps) {
  const { colors, radius, space, type } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        backgroundColor: colors.surfaceAlt,
        borderRadius: radius.md,
        paddingHorizontal: space.md,
        height: 40,
      }}
    >
      {left}
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[{ flex: 1, color: colors.text, padding: 0 }, type.label, noFocusRing, style]}
        {...rest}
      />
    </View>
  );
}
