import React from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';

type Props = {
  /** How many [blanks] are still in the composer. */
  count: number;
  /** The label of the one that would be filled next. */
  nextLabel: string;
  onFillNext: () => void;
};

/**
 * Sits above the composer while a prompt still has blanks in it.
 *
 * A blank cannot be a tappable chip: the composer is a plain TextInput and its
 * text is characters, not components. So the bar does the pointing instead —
 * it selects the next blank's range, and whatever is typed replaces it.
 */
export function BlanksBar({ count, nextLabel, onFillNext }: Props) {
  const { colors, radius, space } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Fill the blank: ${nextLabel}`}
      accessibilityHint={
        count === 1
          ? 'One blank left. Send as it is and you will be asked for it.'
          : `${count} blanks left. Send as it is and you will be asked for them.`
      }
      onPress={onFillNext}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        marginHorizontal: space.sm,
        marginBottom: space.xs,
        paddingHorizontal: space.md,
        paddingVertical: space.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.accent,
        backgroundColor: pressed ? colors.surfaceAlt : colors.accentSoft,
      })}
    >
      <View style={{ flex: 1 }}>
        <Text variant="caption" tone="accent">
          {count === 1 ? '1 blank to fill' : `${count} blanks to fill`}
        </Text>
        <Text variant="label" numberOfLines={1} style={{ marginTop: 1 }}>
          {nextLabel}
        </Text>
      </View>
      <Text variant="label" tone="accent">
        Fill
      </Text>
    </Pressable>
  );
}
