import { FlashList, type FlashListRef } from '@shopify/flash-list';
import React, { useCallback, type ComponentRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { AssistantMessage } from './AssistantMessage';
import { StreamingMessage } from './StreamingMessage';
import { UserMessage } from './UserMessage';
import type { Segment } from '../selection';
import type { Message } from '../types';

type Props = {
  messages: Message[];
  streamingMessageId: string | null;
  lastAssistantId: string | null;
  onRetry: () => void;
  onShowMenu: (message: Message, node: ComponentRef<typeof View> | null) => void;
  /** Id of the message in selection mode, or null. */
  selectingId: string | null;
  selectedStart: number | null;
  onSelectSegment: (segment: Segment) => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /** The catch-up card, when this thread has one. */
  header?: React.ReactElement | null;
  /** The comparison cards, which sit after the last message. */
  footer?: React.ReactElement | null;
  listRef: React.MutableRefObject<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>;
};

export function MessageList({
  messages,
  streamingMessageId,
  lastAssistantId,
  onRetry,
  onShowMenu,
  selectingId,
  selectedStart,
  onSelectSegment,
  onScroll,
  header,
  footer,
  listRef,
}: Props) {
  const { space } = useTheme();

  const renderItem = useCallback(
    ({ item }: { item: Message }) => {
      if (item.role === 'user') {
        return (
          <UserMessage message={item} onShowMenu={(node) => onShowMenu(item, node)} />
        );
      }
      if (item.id === streamingMessageId) return <StreamingMessage />;
      return (
        <AssistantMessage
          message={item}
          onRetry={item.id === lastAssistantId ? onRetry : undefined}
          onShowMenu={(node) => onShowMenu(item, node)}
          selecting={item.id === selectingId}
          selectedStart={selectedStart}
          onSelectSegment={onSelectSegment}
        />
      );
    },
    [
      lastAssistantId,
      onRetry,
      onSelectSegment,
      onShowMenu,
      selectedStart,
      selectingId,
      streamingMessageId,
    ]
  );

  return (
    <FlashList
      ref={listRef as unknown as React.Ref<FlashListRef<Message>>}
      data={messages}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header ?? undefined}
      ListFooterComponent={footer ?? undefined}
      onScroll={onScroll}
      scrollEventThrottle={64}
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: space.lg, paddingBottom: space.lg }}
      showsVerticalScrollIndicator={false}
    />
  );
}
