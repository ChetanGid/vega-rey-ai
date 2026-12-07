import React from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { ChevronDownIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  visible: boolean;
  onPress: () => void;
  bottom: number;
};

export function ScrollToBottomPill({ visible, onPress, bottom }: Props) {
  const { colors, motion } = useTheme();
  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(motion.fast)}
      exiting={FadeOut.duration(motion.fast)}
      style={{ position: 'absolute', alignSelf: 'center', bottom }}
      pointerEvents="box-none"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Scroll to latest"
        onPress={onPress}
        style={({ pressed }) => ({
          width: 34,
          height: 34,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <ChevronDownIcon size={18} color={colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}
