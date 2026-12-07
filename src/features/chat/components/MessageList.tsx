import { FlashList, type FlashListRef } from '@shopify/flash-list';
import React, { useCallback } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { AssistantMessage } from './AssistantMessage';
import { StreamingMessage } from './StreamingMessage';
import { UserMessage } from './UserMessage';
import type { Message } from '../types';

type Props = {
  messages: Message[];
  streamingMessageId: string | null;
  lastAssistantId: string | null;
  onRetry: () => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  listRef: React.MutableRefObject<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>;
};

export function MessageList({
  messages,
  streamingMessageId,
  lastAssistantId,
  onRetry,
  onScroll,
  listRef,
}: Props) {
  const { space } = useTheme();

  const renderItem = useCallback(
    ({ item }: { item: Message }) => {
      if (item.role === 'user') return <UserMessage message={item} />;
      if (item.id === streamingMessageId) return <StreamingMessage />;
      return (
        <AssistantMessage
          message={item}
          onRetry={item.id === lastAssistantId ? onRetry : undefined}
        />
      );
    },
    [lastAssistantId, onRetry, streamingMessageId]
  );

  return (
    <FlashList
      ref={listRef as unknown as React.Ref<FlashListRef<Message>>}
      data={messages}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      onScroll={onScroll}
      scrollEventThrottle={64}
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: space.lg, paddingBottom: space.lg }}
      showsVerticalScrollIndicator={false}
    />
  );
}
