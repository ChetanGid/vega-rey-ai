import React from 'react';
import { View } from 'react-native';

import { useChatStore } from '@/store/chatStore';
import { useTheme } from '@/theme/useTheme';
import { MarkdownBody } from './MarkdownBody';
import { SpeakerRule } from './SpeakerRule';
import { ThinkingDots } from './ThinkingDots';

/**
 * The live reply. This is the only component subscribed to streamText, so a
 * token arriving re-renders this subtree and nothing else in the list.
 */
export function StreamingMessage() {
  const { space } = useTheme();
  const streamText = useChatStore((state) => state.streamText);

  return (
    <View style={{ paddingHorizontal: space.lg, marginBottom: space.xl }}>
      {/* Present while thinking too, so the reply does not shift down when the
          first token lands and the rule appears above it. */}
      <SpeakerRule />
      {streamText ? <MarkdownBody>{streamText}</MarkdownBody> : <ThinkingDots />}
    </View>
  );
}
