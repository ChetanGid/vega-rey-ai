import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/useTheme';

function Dot({ delay }: { delay: number }) {
  const { colors, motion } = useTheme();
  const opacity = useSharedValue(0.25);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: motion.base }),
          withTiming(0.25, { duration: motion.slow })
        ),
        -1,
        false
      )
    );
  }, [delay, motion.base, motion.slow, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textMuted }, style]}
    />
  );
}

/** Shown in place of the reply until the first token arrives. */
export function ThinkingDots() {
  const { space } = useTheme();
  return (
    <View
      accessibilityLabel="Generating a reply"
      style={{ flexDirection: 'row', gap: space.xs, paddingVertical: space.sm }}
    >
      <Dot delay={0} />
      <Dot delay={120} />
      <Dot delay={240} />
    </View>
  );
}
