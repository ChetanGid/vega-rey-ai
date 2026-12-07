import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/useTheme';

export function Skeleton({ width, height = 14 }: { width: number | `${number}%`; height?: number }) {
  const { colors, radius, motion } = useTheme();
  const progress = useSharedValue(0.4);

  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: motion.slow * 3 }), -1, true);
  }, [motion.slow, progress]);

  const animated = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt },
        animated,
      ]}
    />
  );
}
