import { useCallback, useEffect } from 'react';

import { partnerModel } from '@/features/chat/compare';
import type { Attachment } from '@/features/chat/types';
import { useSettingsStore } from '@/store/settingsStore';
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
  const branchAction = useChatStore((s) => s.branchFrom);
  const sendComparedAction = useChatStore((s) => s.sendCompared);
  const keepCandidate = useChatStore((s) => s.keepCandidate);
  const discardComparison = useChatStore((s) => s.discardComparison);

  // Only this thread's comparison. One is in flight at a time, so a comparison
  // started in another chat must not appear in this one.
  const comparison = useChatStore((s) =>
    s.comparison?.threadId === threadId ? s.comparison : null
  );

  const model = useSettingsStore((s) => s.model);
  const comparing = useSettingsStore((s) => s.compareModels);

  useEffect(() => {
    void hydrateThread(threadId);
  }, [hydrateThread, threadId]);

  const send = useCallback(
    (text: string, attachments: Attachment[] = []) => {
      const partner = comparing ? partnerModel(model) : null;
      if (partner) {
        return sendComparedAction(threadId, text, [model, partner], attachments);
      }
      return sendAction(threadId, text, attachments);
    },
    [comparing, model, sendAction, sendComparedAction, threadId]
  );
  const retry = useCallback(() => retryAction(threadId), [retryAction, threadId]);
  const branchFrom = useCallback(
    (messageId: string) => branchAction(threadId, messageId),
    [branchAction, threadId]
  );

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
    branchFrom,
    comparison,
    keepCandidate,
    discardComparison,
    isEmpty: hydrated && messages.length === 0,
  };
}
