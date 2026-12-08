import React, { useEffect } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';
import { POPOVER, popoverPosition, type AnchorRect } from './popoverPosition';

type Props = {
  visible: boolean;
  /** Null until the button has been measured; the card then falls back to the corner. */
  anchor: AnchorRect | null;
  onClose: () => void;
  /** What a screen reader calls the backdrop that dismisses this. */
  closeLabel: string;
  width?: number;
  /**
   * Roughly how tall the card is. Pass it when the anchor can be anywhere on
   * screen, so the card can flip below an anchor near the top instead of
   * running off it.
   */
  estimatedHeight?: number;
  children: React.ReactNode;
};

/**
 * A small card anchored over the control that opened it, with a tail pointing
 * at it. Used instead of a bottom sheet: a handful of choices does not need the
 * bottom third of a phone, and the thread behind stays readable.
 */
export function Popover({
  visible,
  anchor,
  onClose,
  closeLabel,
  width = POPOVER.width,
  estimatedHeight,
  children,
}: Props) {
  const { colors, radius, motion, scheme } = useTheme();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, { duration: motion.fast });
  }, [motion.fast, progress, visible]);

  // Grows out of the button rather than fading in place, so the card reads as
  // belonging to the control that opened it.
  const { left, bottom, top, placement, tailLeft } = popoverPosition({
    anchor,
    screenWidth,
    screenHeight,
    width,
    // Without a measurement: just above where the composer sits.
    fallbackBottom: insets.bottom + 96,
    estimatedHeight,
    topLimit: insets.top + POPOVER.edge,
  });

  const below = placement === 'below';

  // Grows out of the anchor rather than fading in place, so the card reads as
  // belonging to the control that opened it — which means growing downwards
  // when it sits below.
  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { scale: 0.92 + progress.value * 0.08 },
      { translateY: (1 - progress.value) * (below ? -8 : 8) },
    ],
  }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={onClose}
        // No dimming: the card is small enough to read as a menu on its own,
        // and darkening the whole screen for a few items felt heavy.
        style={{ flex: 1 }}
      >
        <Animated.View
          accessibilityViewIsModal
          style={[
            {
              position: 'absolute',
              left,
              width,
              ...(below ? { top: top ?? 0, paddingTop: POPOVER.tail / 2 } : {}),
              ...(below ? {} : { bottom: bottom ?? 0, paddingBottom: POPOVER.tail / 2 }),
            },
            cardStyle,
          ]}
        >
          {/*
            Drawn before the card so the card paints over the half of it that
            overlaps, leaving just the point showing. Kept inside the parent's
            bounds, because Android clips children that sit outside them.
          */}
          {tailLeft === null ? null : (
            <View
              style={{
                position: 'absolute',
                ...(below ? { top: 0 } : { bottom: 0 }),
                left: tailLeft,
                width: POPOVER.tail,
                height: POPOVER.tail,
                borderRadius: 3,
                transform: [{ rotate: '45deg' }],
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          )}

          <View
            style={{
              backgroundColor: colors.surface,
              // md, not lg: the tail meets the card 14pt in, and a larger
              // corner curve would still be bending there.
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              overflow: 'hidden',
              // Lifts it off the thread on light backgrounds; dark mode leans
              // on the border instead, where a shadow would not show.
              ...(scheme === 'light'
                ? {
                    shadowColor: '#000',
                    shadowOpacity: 0.12,
                    shadowRadius: 16,
                    shadowOffset: { width: 0, height: 6 },
                    elevation: 6,
                  }
                : null),
            }}
          >
            {children}
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
