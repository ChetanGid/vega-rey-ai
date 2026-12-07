import React from 'react';
import { Pressable, View } from 'react-native';

import { relativeTime } from '@/lib/dateFormat';
import type { Thread } from '@/features/chat/types';
import { Text } from '@/ui/Text';
import { PinIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  thread: Thread;
  active: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

/** Two lines — title plus a preview of the last turn. */
export function ThreadRow({ thread, active, onPress, onLongPress }: Props) {
  const { colors, radius, space } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open chat: ${thread.title}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        marginHorizontal: space.sm,
        paddingHorizontal: space.md,
        paddingVertical: space.md,
        borderRadius: radius.md,
        backgroundColor: active
          ? colors.accentSoft
          : pressed
            ? colors.surfaceAlt
            : 'transparent',
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {thread.pinned ? <PinIcon size={13} color={colors.textFaint} /> : null}
        <Text
          variant="label"
          numberOfLines={1}
          tone={active ? 'accent' : 'default'}
          style={{ flex: 1 }}
        >
          {thread.title}
        </Text>
        <Text variant="caption" tone="faint">
          {relativeTime(thread.updatedAt)}
        </Text>
      </View>

      {thread.preview ? (
        <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
          {thread.preview}
        </Text>
      ) : null}
    </Pressable>
  );
}
