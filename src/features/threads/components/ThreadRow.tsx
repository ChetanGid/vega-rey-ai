import React from 'react';
import { Pressable, View } from 'react-native';

import { relativeTime } from '@/lib/dateFormat';
import type { Thread } from '@/features/chat/types';
import { Text } from '@/ui/Text';
import { BranchIcon, PinIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  thread: Thread;
  active: boolean;
  /** 0 for a chat of its own, 1+ for one branched from the row above. */
  depth?: number;
  onPress: () => void;
  onLongPress: () => void;
};

/** Two lines — title plus a preview of the last turn. */
export function ThreadRow({ thread, active, depth = 0, onPress, onLongPress }: Props) {
  const { colors, radius, space } = useTheme();

  const isBranch = depth > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        isBranch ? `Open branch: ${thread.title}` : `Open chat: ${thread.title}`
      }
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        marginHorizontal: space.sm,
        marginLeft: space.sm + depth * space.lg,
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
        {isBranch ? <BranchIcon size={13} color={colors.textFaint} /> : null}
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
