import React from 'react';
import { View } from 'react-native';

import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';
import { MarkdownBody } from './MarkdownBody';
import { MessageActions } from './MessageActions';
import { SpeakerRule } from './SpeakerRule';
import type { Message } from '../types';

type Props = {
  message: Message;
  onRetry?: () => void;
};

/** A finished assistant turn: a speaker rule, full-width text, actions underneath. */
export function AssistantMessage({ message, onRetry }: Props) {
  const { space, colors } = useTheme();

  return (
    <View style={{ paddingHorizontal: space.lg, marginBottom: space.xl }}>
      <SpeakerRule />

      {message.text ? <MarkdownBody>{message.text}</MarkdownBody> : null}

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
        <MessageActions text={message.text} onRetry={onRetry} />
      ) : null}
    </View>
  );
}
