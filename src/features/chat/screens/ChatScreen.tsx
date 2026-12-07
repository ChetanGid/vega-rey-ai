import { useRouter } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createId } from '@/lib/id';
import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';
import { ChatHeader } from '../components/ChatHeader';
import { Composer } from '../components/Composer';
import { EmptyChatState } from '../components/EmptyChatState';
import { MessageList } from '../components/MessageList';
import { ScrollToBottomPill } from '../components/ScrollToBottomPill';
import { useAutoScroll } from '../hooks/useAutoScroll';
import { useChatThread } from '../hooks/useChatThread';
import { useKeyboardInsets } from '../hooks/useKeyboardInsets';

type Props = {
  threadId: string;
  onOpenDrawer: () => void;
};

export function ChatScreen({ threadId, onOpenDrawer }: Props) {
  const { colors, space } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { thread, messages, isStreaming, streamingMessageId, error, send, abort, retry, isEmpty } =
    useChatThread(threadId);

  const { listRef, onScroll, showJumpButton, scrollToEnd } = useAutoScroll(
    threadId,
    messages.length
  );

  const { containerStyle, composerStyle } = useKeyboardInsets(insets.bottom, space.sm);

  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i].id;
    }
    return null;
  }, [messages]);

  const onNewChat = useCallback(() => {
    // This thread is already blank — no reason to mint another.
    if (messages.length === 0) return;
    router.replace({ pathname: '/chat/[threadId]', params: { threadId: createId('thr') } });
  }, [messages.length, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <ChatHeader
        title={messages.length === 0 ? 'New chat' : (thread?.title ?? 'Chat')}
        onOpenDrawer={onOpenDrawer}
        onNewChat={onNewChat}
      />

      {/* Shrinks by the keyboard's height, so the composer below stays visible. */}
      <Animated.View style={[{ flex: 1 }, containerStyle]}>
        <View style={{ flex: 1 }}>
          {isEmpty ? (
            <EmptyChatState onPickPrompt={send} />
          ) : (
            <MessageList
              messages={messages}
              streamingMessageId={streamingMessageId}
              lastAssistantId={lastAssistantId}
              onRetry={retry}
              onScroll={onScroll}
              listRef={listRef}
            />
          )}

          <ScrollToBottomPill
            visible={showJumpButton && !isEmpty}
            onPress={() => scrollToEnd(true)}
            bottom={space.md}
          />
        </View>

        {error ? (
          <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
            <Text variant="caption" tone="danger">
              {error}
            </Text>
          </View>
        ) : null}

        <Composer
          onSend={send}
          onStop={abort}
          isStreaming={isStreaming}
          paddingStyle={composerStyle}
        />
      </Animated.View>
    </View>
  );
}
