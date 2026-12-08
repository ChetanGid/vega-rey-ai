import React, { useRef, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { describeAttachments } from '@/lib/describeAttachments';
import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';
import type { Message } from '../types';
import { MessageAttachments } from './MessageAttachments';

/**
 * User turns are right-aligned tinted blocks; assistant turns are full-bleed
 * text under a rule. Giving only one side a container is what keeps the thread
 * from reading like a messenger.
 */
type Props = {
  message: Message;
  onShowMenu?: (node: ComponentRef<typeof View> | null) => void;
};

export function UserMessage({ message, onShowMenu }: Props) {
  const { colors, radius, space } = useTheme();
  const bubbleRef = useRef<ComponentRef<typeof View>>(null);

  // A turn can be attachments only, in which case there is no text to read out.
  const label = message.text
    ? `You said: ${message.text}`
    : `You sent: ${describeAttachments(message.attachments)}`;

  return (
    <View style={{ alignItems: 'flex-end', paddingHorizontal: space.lg, marginBottom: space.xl }}>
      <Pressable
        ref={bubbleRef}
        onLongPress={onShowMenu ? () => onShowMenu(bubbleRef.current) : undefined}
        accessibilityRole="text"
        accessibilityLabel={label}
        accessibilityHint={onShowMenu ? 'Long press for more actions' : undefined}
        style={({ pressed }) => ({
          maxWidth: '84%',
          backgroundColor: colors.userBubble,
          borderRadius: radius.md,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          opacity: pressed ? 0.8 : 1,
          gap: space.sm,
        })}
      >
        <MessageAttachments attachments={message.attachments} />
        {message.text ? (
          // The 14pt slot, but at regular weight: this is read, not a control.
          <Text variant="label" style={{ fontWeight: '400' }}>
            {message.text}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}
