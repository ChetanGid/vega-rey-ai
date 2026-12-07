import { create } from 'zustand';

import { streamReply } from '@/api/endpoints/chat';
import { messageRepo } from '@/db/repositories/messageRepo';
import type { Attachment, Message } from '@/features/chat/types';
import { describeAttachments } from '@/lib/describeAttachments';
import { createId } from '@/lib/id';
import { haptics } from '@/lib/haptics';
import { logger } from '@/lib/logger';
import { titleFromFirstMessage } from '@/lib/titleFromFirstMessage';
import { useSettingsStore } from './settingsStore';
import { useThreadStore } from './threadStore';

type StreamTarget = { threadId: string; messageId: string };

type ChatState = {
  /** Completed messages per thread. The in-flight reply lives in streamText. */
  messages: Record<string, Message[]>;
  hydratedThreads: Record<string, boolean>;
  streaming: StreamTarget | null;
  /** Text of the reply currently arriving. Only the live bubble subscribes to this. */
  streamText: string;
  error: string | null;

  hydrateThread: (threadId: string) => Promise<void>;
  send: (threadId: string, text: string, attachments?: Attachment[]) => Promise<void>;
  abort: () => void;
  retryLast: (threadId: string) => Promise<void>;
  dropThread: (threadId: string) => void;
};

/** Kept outside the store: an AbortController is not serialisable state. */
let controller: AbortController | null = null;

const previewOf = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 140);

export const useChatStore = create<ChatState>((set, get) => ({
  messages: {},
  hydratedThreads: {},
  streaming: null,
  streamText: '',
  error: null,

  async hydrateThread(threadId) {
    if (get().hydratedThreads[threadId]) return;
    try {
      const messages = await messageRepo.listByThread(threadId);
      set((state) => ({
        messages: { ...state.messages, [threadId]: messages },
        hydratedThreads: { ...state.hydratedThreads, [threadId]: true },
      }));
    } catch (error) {
      logger.error('message hydrate failed', error);
      set((state) => ({
        hydratedThreads: { ...state.hydratedThreads, [threadId]: true },
      }));
    }
  },

  async send(threadId, rawText, attachments = []) {
    const text = rawText.trim();
    // Attachments alone are a valid message — a photo needs no caption.
    if ((!text && attachments.length === 0) || get().streaming) return;

    const now = Date.now();
    const userMessage: Message = {
      id: createId('msg'),
      threadId,
      role: 'user',
      text,
      attachments,
      createdAt: now,
      status: 'complete',
    };
    const assistantMessage: Message = {
      id: createId('msg'),
      threadId,
      role: 'assistant',
      text: '',
      attachments: [],
      createdAt: now + 1,
      status: 'streaming',
    };

    const existing = get().messages[threadId] ?? [];
    const isFirstMessage = existing.length === 0;

    set((state) => ({
      messages: {
        ...state.messages,
        [threadId]: [...existing, userMessage, assistantMessage],
      },
      streaming: { threadId, messageId: assistantMessage.id },
      streamText: '',
      error: null,
    }));

    haptics.send();
    void messageRepo.upsert(userMessage).catch(() => {});

    const threadStore = useThreadStore.getState();
    // The thread row is created here rather than at navigation time, so an
    // unused "New chat" never lands in Recents.
    threadStore.ensureThread(threadId);
    // With no text, the attachments stand in for it, so the thread is still
    // named something better than "New chat" in Recents.
    const summary = text || describeAttachments(attachments);
    threadStore.touchThread(threadId, {
      ...(isFirstMessage ? { title: titleFromFirstMessage(summary) } : {}),
      preview: previewOf(summary),
    });

    controller = new AbortController();
    let buffer = '';
    let failure: string | null = null;

    try {
      const history = [...existing, userMessage].map(
        ({ role, text: body, attachments: files }) => ({ role, text: body, attachments: files })
      );

      for await (const event of streamReply({
        threadId,
        messages: history,
        model: useSettingsStore.getState().model,
        signal: controller.signal,
      })) {
        if (event.type === 'delta') {
          buffer += event.text;
          set({ streamText: buffer });
        } else if (event.type === 'error') {
          failure = event.message;
          break;
        } else {
          break;
        }
      }
    } catch (error) {
      failure = error instanceof Error ? error.message : 'Something went wrong';
      logger.error('stream failed', error);
    }

    const aborted = controller?.signal.aborted ?? false;
    controller = null;

    const finished: Message = {
      ...assistantMessage,
      text: buffer,
      status: failure ? 'error' : aborted ? 'aborted' : 'complete',
    };

    set((state) => ({
      messages: {
        ...state.messages,
        [threadId]: (state.messages[threadId] ?? []).map((message) =>
          message.id === finished.id ? finished : message
        ),
      },
      streaming: null,
      streamText: '',
      error: failure,
    }));

    if (buffer) {
      void messageRepo.upsert(finished).catch(() => {});
      useThreadStore.getState().touchThread(threadId, { preview: previewOf(buffer) });
    }
    if (!failure && !aborted) haptics.done();
  },

  abort() {
    controller?.abort();
    haptics.warn();
  },

  /** Removes the last exchange and re-sends the user's prompt. */
  async retryLast(threadId) {
    const messages = get().messages[threadId] ?? [];
    const lastUser = [...messages].reverse().find((message) => message.role === 'user');
    if (!lastUser) return;

    const keep = messages.slice(0, messages.indexOf(lastUser));
    const dropped = messages.slice(messages.indexOf(lastUser));

    set((state) => ({ messages: { ...state.messages, [threadId]: keep } }));
    await Promise.all(dropped.map((message) => messageRepo.remove(message.id).catch(() => {})));

    // The same files go back out: their rows were dropped above, but nothing
    // deleted them from disk, so the replacement message reuses them in place.
    await get().send(threadId, lastUser.text, lastUser.attachments);
  },

  dropThread(threadId) {
    set((state) => {
      const { [threadId]: _removed, ...messages } = state.messages;
      const { [threadId]: _flag, ...hydratedThreads } = state.hydratedThreads;
      return { messages, hydratedThreads };
    });
  },
}));

/**
 * A stable empty array. Returning a fresh `[]` from a selector gives
 * useSyncExternalStore a new snapshot on every call, which React treats as a
 * changed store and re-renders in a loop.
 */
const NO_MESSAGES: Message[] = [];

/** Selector helpers — keep component subscriptions as narrow as possible. */
export const selectThreadMessages = (threadId: string) => (state: ChatState) =>
  state.messages[threadId] ?? NO_MESSAGES;

export const selectIsStreamingIn = (threadId: string) => (state: ChatState) =>
  state.streaming?.threadId === threadId;
