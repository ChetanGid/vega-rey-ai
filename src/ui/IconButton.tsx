import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

type Props = {
  onPress: () => void;
  children: React.ReactNode;
  accessibilityLabel: string;
  size?: number;
  variant?: 'plain' | 'filled' | 'accent';
  /** 'square' means the small radius from the token scale, not actual corners. */
  shape?: 'round' | 'square';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  onPress,
  children,
  accessibilityLabel,
  size = 38,
  variant = 'plain',
  shape = 'round',
  disabled = false,
  style,
}: Props) {
  const { colors, radius, layout } = useTheme();

  const background =
    variant === 'filled' ? colors.surfaceAlt : variant === 'accent' ? colors.accent : 'transparent';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={layout.hitSlop}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: shape === 'square' ? radius.md : radius.pill,
          backgroundColor: background,
          opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
