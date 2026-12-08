import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { copyText } from '@/lib/clipboard';
import { createId } from '@/lib/id';
import { Text } from '@/ui/Text';
import { BookIcon, BranchIcon, CopyIcon, InfoIcon, SparkIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';
import { ChatHeader } from '../components/ChatHeader';
import { Composer } from '../components/Composer';
import { EmptyChatState } from '../components/EmptyChatState';
import { MessageList } from '../components/MessageList';
import { CatchUpCard, CatchUpPlaceholder } from '../components/CatchUpCard';
import { ComparisonCards, ComparisonPrompt } from '../components/ComparisonCards';
import { MessageMenu, type MessageMenuItem } from '../components/MessageMenu';
import { ReadingOverlay } from '../components/ReadingOverlay';
import { SentContextSheet } from '../components/SentContextSheet';
import { SelectionBar, type SelectionAction } from '../components/SelectionBar';
import { ScrollToBottomPill } from '../components/ScrollToBottomPill';
import { useAutoScroll } from '../hooks/useAutoScroll';
import { useChatThread } from '../hooks/useChatThread';
import { measureNode, useMessageMenu } from '../hooks/useMessageMenu';
import { useCatchUp, useCatchUpActions } from '../hooks/useCatchUp';
import { useSelectionMode } from '../hooks/useSelectionMode';
import { quotedRequest } from '../selection';
import { useKeyboardInsets } from '../hooks/useKeyboardInsets';
import type { Message } from '../types';

type Props = {
  threadId: string;
  onOpenDrawer: () => void;
};

export function ChatScreen({ threadId, onOpenDrawer }: Props) {
  const { colors, space } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const {
    thread,
    messages,
    isStreaming,
    streamingMessageId,
    error,
    send,
    abort,
    retry,
    branchFrom,
    comparison,
    keepCandidate,
    discardComparison,
    isEmpty,
  } = useChatThread(threadId);

  const menu = useMessageMenu();
  const selection = useSelectionMode();
  /** The reply being read full screen, or null. */
  const [reading, setReading] = useState<string | null>(null);
  /** The reply whose request is being inspected, or null. */
  const [inspecting, setInspecting] = useState<Message | null>(null);

  const { listRef, onScroll, showJumpButton, scrollToEnd } = useAutoScroll(
    threadId,
    messages.length
  );

  const { containerStyle, composerStyle } = useKeyboardInsets(insets.bottom, space.sm);

  const catchUp = useCatchUp(threadId, messages);
  const catchUpActions = useCatchUpActions(threadId, messages);

  const header = useMemo(() => {
    if (catchUp.kind === 'none') return null;
    if (catchUp.kind === 'summary') {
      return (
        <CatchUpCard
          bullets={catchUp.entry.bullets}
          earlier={catchUp.earlier}
          onJumpToEnd={() => scrollToEnd(true)}
          onDismiss={catchUpActions.dismiss}
        />
      );
    }
    return (
      <CatchUpPlaceholder
        failed={catchUp.kind === 'failed'}
        onRetry={catchUpActions.retry}
        onDismiss={catchUpActions.hide}
      />
    );
  }, [catchUp, catchUpActions, scrollToEnd]);

  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i].id;
    }
    return null;
  }, [messages]);

  const onShowMenu = useCallback(
    (message: Message, node: ComponentRef<typeof View> | null) => {
      measureNode(node, (anchor) => menu.openFor(message, anchor));
    },
    [menu]
  );

  const menuItems = useMemo((): MessageMenuItem[] => {
    const message = menu.target?.message;
    if (!message) return [];

    return [
      {
        key: 'branch',
        label: 'Branch from here',
        hint: 'New chat with everything above. This one stays as it is.',
        icon: <BranchIcon size={16} color={colors.textMuted} />,
        onPress: () => {
          const branchId = branchFrom(message.id);
          if (branchId) {
            router.replace({ pathname: '/chat/[threadId]', params: { threadId: branchId } });
          }
        },
      },
      ...(message.role === 'assistant' && message.text
        ? [
            {
              key: 'read',
              label: 'Reading mode',
              hint: 'Full screen, nothing else on it.',
              icon: <BookIcon size={16} color={colors.textMuted} />,
              onPress: () => setReading(message.text),
            },
            {
              key: 'sent',
              label: 'What was sent',
              hint: 'The instructions, messages and files behind this answer.',
              icon: <InfoIcon size={16} color={colors.textMuted} />,
              onPress: () => setInspecting(message),
            },
            {
              key: 'select',
              label: 'Act on a sentence',
              hint: 'Pick one line, then explain, shorten or rewrite it.',
              icon: <SparkIcon size={16} color={colors.textMuted} />,
              onPress: () => selection.start(message.id),
            },
          ]
        : []),
      {
        key: 'copy',
        label: 'Copy text',
        icon: <CopyIcon size={16} color={colors.textMuted} />,
        onPress: () => void copyText(message.text),
      },
    ];
  }, [branchFrom, colors.textMuted, menu.target?.message, router, selection]);

  const onAct = useCallback(
    (action: SelectionAction) => {
      const quote = selection.segment?.text;
      if (!quote) return;
      selection.stop();
      void send(quotedRequest(quote, action.instruction));
    },
    [selection, send]
  );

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
          {isEmpty && !comparison ? (
            <EmptyChatState onPickPrompt={send} />
          ) : (
            <MessageList
              messages={messages}
              streamingMessageId={streamingMessageId}
              lastAssistantId={lastAssistantId}
              onRetry={retry}
              onShowMenu={onShowMenu}
              selectingId={selection.activeMessageId}
              selectedStart={selection.segment?.start ?? null}
              onSelectSegment={selection.choose}
              onScroll={onScroll}
              header={header}
              footer={
                comparison ? (
                  <>
                    <ComparisonPrompt text={comparison.prompt} />
                    <ComparisonCards
                      comparison={comparison}
                      onKeep={(model) => void keepCandidate(model)}
                      onDiscard={discardComparison}
                    />
                  </>
                ) : null
              }
              listRef={listRef}
            />
          )}

          <ScrollToBottomPill
            visible={showJumpButton && !isEmpty && comparison === null}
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

        {selection.activeMessageId && selection.segment ? (
          <SelectionBar
            quote={selection.segment.text}
            onAct={onAct}
            onDismiss={selection.stop}
          />
        ) : null}

        {selection.activeMessageId && !selection.segment ? (
          // Pressable, so there is a way out without having to pick a line
          // first — the mode is easy to enter by accident from the menu.
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel selecting"
            onPress={selection.stop}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              paddingHorizontal: space.lg,
              paddingBottom: space.sm,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text variant="caption" tone="accent" style={{ flex: 1 }}>
              Tap a line in that reply to act on it.
            </Text>
            <Text variant="caption" tone="muted">
              Cancel
            </Text>
          </Pressable>
        ) : null}

        <Composer
          onSend={send}
          onStop={abort}
          isStreaming={isStreaming}
          onManagePrompts={() => router.push('/prompts')}
          threadId={threadId}
          paddingStyle={composerStyle}
        />
      </Animated.View>

      <MessageMenu
        visible={menu.target !== null}
        anchor={menu.target?.anchor ?? null}
        items={menuItems}
        onClose={menu.close}
      />

      <ReadingOverlay text={reading} onClose={() => setReading(null)} />

      <SentContextSheet message={inspecting} onClose={() => setInspecting(null)} />
    </View>
  );
}
