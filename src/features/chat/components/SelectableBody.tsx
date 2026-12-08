import React, { useMemo } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { splitSegments, type Segment } from '../selection';

type Props = {
  text: string;
  /** The segment currently chosen, by its start offset. Null for none. */
  selectedStart: number | null;
  onSelect: (segment: Segment) => void;
};

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

/**
 * The reply with each sentence tappable, shown in place of the markdown while
 * a selection is being made.
 *
 * Markdown is not rendered here: the pieces have to be separate nodes to be
 * tappable, and formatting that spans a sentence boundary cannot survive being
 * cut up. The mode is transient and has one job, so plain text is the honest
 * trade — the formatted version is one tap away again.
 */
export function SelectableBody({ text, selectedStart, onSelect }: Props) {
  const { colors, radius, space, type } = useTheme();
  const segments = useMemo(() => splitSegments(text), [text]);

  return (
    <View style={{ gap: space.xs }}>
      {segments.map((segment) => {
        const selected = segment.start === selectedStart;
        const isCode = segment.kind === 'block' && segment.text.startsWith('```');

        return (
          <Pressable
            key={segment.start}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={segment.text}
            accessibilityHint={selected ? 'Selected. Tap again to clear.' : 'Select this'}
            onPress={() => onSelect(segment)}
            style={({ pressed }) => ({
              borderRadius: radius.sm,
              paddingHorizontal: space.xs,
              paddingVertical: 1,
              marginHorizontal: -space.xs,
              backgroundColor: selected
                ? colors.accentSoft
                : pressed
                  ? colors.surfaceAlt
                  : 'transparent',
            })}
          >
            <Text
              style={[
                isCode ? { ...type.mono, fontFamily: MONO } : type.reading,
                { color: colors.text },
              ]}
            >
              {segment.text}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
