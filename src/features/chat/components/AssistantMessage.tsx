import React, { type ComponentRef } from 'react';
import { View } from 'react-native';

import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';
import { MarkdownBody } from './MarkdownBody';
import { SelectableBody } from './SelectableBody';
import { MessageActions } from './MessageActions';
import { SpeakerRule } from './SpeakerRule';
import type { Segment } from '../selection';
import type { Message } from '../types';

type Props = {
  message: Message;
  onRetry?: () => void;
  onShowMenu?: (node: ComponentRef<typeof View> | null) => void;
  /** True while this reply is the one being picked apart. */
  selecting?: boolean;
  /** Start offset of the chosen sentence, or null for none yet. */
  selectedStart?: number | null;
  onSelectSegment?: (segment: Segment) => void;
};

/** A finished assistant turn: a speaker rule, full-width text, actions underneath. */
export function AssistantMessage({
  message,
  onRetry,
  onShowMenu,
  selecting = false,
  selectedStart = null,
  onSelectSegment,
}: Props) {
  const { space, colors } = useTheme();

  return (
    <View style={{ paddingHorizontal: space.lg, marginBottom: space.xl }}>
      <SpeakerRule />

      {message.text ? (
        selecting && onSelectSegment ? (
          <SelectableBody
            text={message.text}
            selectedStart={selectedStart}
            onSelect={onSelectSegment}
          />
        ) : (
          <MarkdownBody>{message.text}</MarkdownBody>
        )
      ) : null}

      {message.status === 'error' ? (
        <View
          style={{
            borderLeftWidth: 2,
            borderLeftColor: colors.danger,
            paddingLeft: space.md,
            marginBottom: space.sm,
          }}
        >
          <Text variant="label" tone="danger">
            That reply didn&apos;t finish.
          </Text>
        </View>
      ) : null}

      {message.status === 'aborted' ? (
        <Text variant="caption" tone="faint" style={{ marginBottom: space.xs }}>
          Stopped
        </Text>
      ) : null}

      {message.text || message.status === 'error' ? (
        <MessageActions text={message.text} onRetry={onRetry} onShowMenu={onShowMenu} />
      ) : null}
    </View>
  );
}
