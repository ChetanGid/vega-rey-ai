import { useCallback, useEffect } from 'react';

import type { Attachment } from '@/features/chat/types';
import { useChatStore, selectThreadMessages, selectIsStreamingIn } from '@/store/chatStore';
import { useThreadStore } from '@/store/threadStore';

/** Everything one chat screen needs, bound to a single thread id. */
export function useChatThread(threadId: string) {
  const messages = useChatStore(selectThreadMessages(threadId));
  const isStreaming = useChatStore(selectIsStreamingIn(threadId));
  const streamingMessageId = useChatStore((s) =>
    s.streaming?.threadId === threadId ? s.streaming.messageId : null
  );
  const error = useChatStore((s) => s.error);
  const hydrated = useChatStore((s) => Boolean(s.hydratedThreads[threadId]));

  const thread = useThreadStore((s) => s.threads.find((t) => t.id === threadId));

  const hydrateThread = useChatStore((s) => s.hydrateThread);
  const sendAction = useChatStore((s) => s.send);
  const abort = useChatStore((s) => s.abort);
  const retryAction = useChatStore((s) => s.retryLast);

  useEffect(() => {
    void hydrateThread(threadId);
  }, [hydrateThread, threadId]);

  const send = useCallback(
    (text: string, attachments: Attachment[] = []) => sendAction(threadId, text, attachments),
    [sendAction, threadId]
  );
  const retry = useCallback(() => retryAction(threadId), [retryAction, threadId]);

  return {
    thread,
    messages,
    isStreaming,
    streamingMessageId,
    error,
    hydrated,
    send,
    abort,
    retry,
    isEmpty: hydrated && messages.length === 0,
  };
}
