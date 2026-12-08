import { create } from 'zustand';

import { streamReply } from '@/api/endpoints/chat';
import { messageRepo } from '@/db/repositories/messageRepo';
import {
  comparisonSettled,
  type Candidate,
  type Comparison,
} from '@/features/chat/compare';
import type { Attachment, Message, SentContext } from '@/features/chat/types';
import { describeAttachments } from '@/lib/describeAttachments';
import { createId } from '@/lib/id';
import { haptics } from '@/lib/haptics';
import { logger } from '@/lib/logger';
import { titleFromFirstMessage } from '@/lib/titleFromFirstMessage';
import { instructionsForProject, projectNameOf } from './projectStore';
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
  /**
   * A two-model comparison in progress or awaiting a choice. One at a time,
   * and never written to the database until a candidate is kept.
   */
  comparison: Comparison | null;
  error: string | null;

  hydrateThread: (threadId: string) => Promise<void>;
  send: (threadId: string, text: string, attachments?: Attachment[]) => Promise<void>;
  abort: () => void;
  retryLast: (threadId: string) => Promise<void>;
  /** Asks two models the same question and holds both answers for a choice. */
  sendCompared: (
    threadId: string,
    text: string,
    models: [string, string],
    attachments?: Attachment[]
  ) => Promise<void>;
  /** Commits one candidate to the thread and discards the rest. */
  keepCandidate: (model: string) => Promise<void>;
  /** Throws the whole comparison away, question included. */
  discardComparison: () => void;
  /**
   * Forks a new thread carrying every message up to and including `messageId`.
   * Returns the new thread's id, or null if there was nothing to copy.
   */
  branchFrom: (threadId: string, messageId: string) => string | null;
  dropThread: (threadId: string) => void;
};

/** Kept outside the store: an AbortController is not serialisable state. */
let controller: AbortController | null = null;

/**
 * Attachments staged for a comparison, by thread.
 *
 * Outside the store for the same reason as the controller: an Attachment
 * carries a file path, and the comparison is state the UI re-renders on. They
 * are handed back when a candidate is kept, or dropped when it is discarded.
 */
const pendingAttachments = new Map<string, Attachment[]>();

/** Updates one candidate in place, leaving the others alone. */
function patchCandidate(
  set: (updater: (state: ChatState) => Partial<ChatState>) => void,
  model: string,
  patch: Partial<Candidate>
) {
  set((state) => {
    if (!state.comparison) return {};
    return {
      comparison: {
        ...state.comparison,
        candidates: state.comparison.candidates.map((candidate) =>
          candidate.model === model ? { ...candidate, ...patch } : candidate
        ),
      },
    };
  });
}

const previewOf = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 140);

/** How much of the branch point goes into the new chat's name. */
const BRANCH_HINT_MAX = 28;

/**
 * "Billing bug" branched at a question about rounding becomes
 * "Billing bug - rounding rule". Named from the last thing the user asked in
 * the copied part, because that is what the branch is about — the reply it was
 * taken from may be pages long.
 */
function branchTitle(parentTitle: string | undefined, slice: Message[]): string {
  const base = parentTitle && parentTitle !== 'New chat' ? parentTitle : '';
  const lastAsk = [...slice].reverse().find((message) => message.role === 'user');
  const hint = (lastAsk?.text ?? '').replace(/\s+/g, ' ').trim();

  if (!base) return titleFromFirstMessage(hint);
  if (!hint) return `${base} — branch`;

  const short =
    hint.length <= BRANCH_HINT_MAX
      ? hint
      : `${hint.slice(0, BRANCH_HINT_MAX).trimEnd()}…`;
  return `${base} — ${short}`;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: {},
  hydratedThreads: {},
  streaming: null,
  streamText: '',
  comparison: null,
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

    const threadStore = useThreadStore.getState();
    // The thread row is created here rather than at navigation time, so an
    // unused "New chat" never lands in Recents. Done first because the reply
    // needs to know which project — and so which instructions — it is under.
    const thread = threadStore.ensureThread(threadId);
    const instructions = instructionsForProject(thread.projectId);
    const model = useSettingsStore.getState().model;

    const now = Date.now();
    const userMessage: Message = {
      id: createId('msg'),
      threadId,
      role: 'user',
      text,
      attachments,
      createdAt: now,
      status: 'complete',
      model: null,
      context: null,
    };
    const assistantMessage: Message = {
      id: createId('msg'),
      threadId,
      role: 'assistant',
      text: '',
      attachments: [],
      createdAt: now + 1,
      status: 'streaming',
      model,
      context: null,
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
    const startedAt = Date.now();

    // Declared outside the try because the context record below needs its
    // length. Named `sent`, not `history`: a block-scoped `history` leaks to
    // the DOM `History` global when read from an outer scope, and `.length`
    // typechecks there, so the mistake is silent.
    const sent = [...existing, userMessage].map(
      ({ role, text: body, attachments: files }) => ({ role, text: body, attachments: files })
    );

    try {
      for await (const event of streamReply({
        threadId,
        messages: sent,
        model,
        instructions,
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

    /**
     * Written now, not derived later. By the time anyone looks at this reply
     * the thread has grown, the selected model may have changed and the
     * project's instructions may have been edited — so a figure worked out
     * afterwards would be a guess wearing the clothes of a fact.
     */
    const context: SentContext = {
      messageCount: sent.length,
      // Nothing is trimmed yet: the whole thread goes out every time. When a
      // window is introduced this is where the count belongs.
      omittedCount: 0,
      instructions: instructions || null,
      projectName: projectNameOf(thread.projectId),
      attachmentNames: attachments.map((attachment) => attachment.name),
      elapsedMs: failure || aborted ? null : Date.now() - startedAt,
    };

    const finished: Message = {
      ...assistantMessage,
      text: buffer,
      status: failure ? 'error' : aborted ? 'aborted' : 'complete',
      context,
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

  /**
   * Asks both models the same question, concurrently.
   *
   * The question is held in the comparison rather than written to the thread.
   * If the app dies mid-comparison the question is lost with it, which is
   * better than reopening the chat to a question that has no answer and no way
   * to get one.
   */
  async sendCompared(threadId, rawText, models, attachments = []) {
    const text = rawText.trim();
    if ((!text && attachments.length === 0) || get().streaming || get().comparison) return;

    const threadStore = useThreadStore.getState();
    const thread = threadStore.ensureThread(threadId);
    const instructions = instructionsForProject(thread.projectId);

    const existing = get().messages[threadId] ?? [];
    const askedAt = Date.now();

    // Held aside so keeping a candidate can attach them, and discarding can
    // let them go.
    pendingAttachments.set(threadId, attachments);

    set({
      comparison: {
        threadId,
        prompt: text,
        attachmentIds: attachments.map((attachment) => attachment.id),
        askedAt,
        candidates: models.map((model) => ({
          model,
          text: '',
          elapsedMs: null,
          status: 'streaming' as const,
          error: null,
        })),
      },
      error: null,
    });

    haptics.send();

    const sent: Pick<Message, 'role' | 'text' | 'attachments'>[] = [
      ...existing.map(({ role, text: body, attachments: files }) => ({
        role,
        text: body,
        attachments: files,
      })),
      { role: 'user', text, attachments },
    ];

    // One controller for both: stopping a comparison stops the comparison.
    controller = new AbortController();
    const signal = controller.signal;

    const run = async (model: string) => {
      let buffer = '';
      let failure: string | null = null;
      try {
        for await (const event of streamReply({
          threadId,
          messages: sent,
          model,
          instructions,
          signal,
        })) {
          if (event.type === 'delta') {
            buffer += event.text;
            patchCandidate(set, model, { text: buffer });
          } else if (event.type === 'error') {
            failure = event.message;
            break;
          } else {
            break;
          }
        }
      } catch (error) {
        failure = error instanceof Error ? error.message : 'Something went wrong';
        logger.error('comparison stream failed', error);
      }

      patchCandidate(set, model, {
        text: buffer,
        elapsedMs: Date.now() - askedAt,
        status: failure ? 'error' : 'complete',
        error: failure,
      });
    };

    await Promise.all(models.map(run));
    controller = null;

    const comparison = get().comparison;
    if (comparison && comparisonSettled(comparison)) haptics.done();
  },

  /**
   * Writes the chosen answer into the thread, with the question above it, and
   * forgets the other. The discarded one is not recorded anywhere: a thread
   * that quietly kept both would not be the thread the person thinks they have.
   */
  async keepCandidate(model) {
    const comparison = get().comparison;
    if (!comparison) return;

    const chosen = comparison.candidates.find((candidate) => candidate.model === model);
    if (!chosen || chosen.status !== 'complete') return;

    const { threadId, prompt, askedAt } = comparison;
    const existing = get().messages[threadId] ?? [];
    const isFirstMessage = existing.length === 0;

    const attachments = pendingAttachments.get(threadId) ?? [];
    pendingAttachments.delete(threadId);

    const userMessage: Message = {
      id: createId('msg'),
      threadId,
      role: 'user',
      text: prompt,
      attachments,
      createdAt: askedAt,
      status: 'complete',
      model: null,
      context: null,
    };

    const thread = useThreadStore.getState().threads.find((candidate) => candidate.id === threadId);
    const instructions = instructionsForProject(thread?.projectId ?? null);

    const reply: Message = {
      id: createId('msg'),
      threadId,
      role: 'assistant',
      text: chosen.text,
      attachments: [],
      createdAt: askedAt + 1,
      status: 'complete',
      model: chosen.model,
      context: {
        messageCount: existing.length + 1,
        omittedCount: 0,
        instructions: instructions || null,
        projectName: projectNameOf(thread?.projectId ?? null),
        attachmentNames: attachments.map((attachment) => attachment.name),
        elapsedMs: chosen.elapsedMs,
      },
    };

    set((state) => ({
      messages: { ...state.messages, [threadId]: [...existing, userMessage, reply] },
      comparison: null,
    }));

    const summary = prompt || describeAttachments(attachments);
    useThreadStore.getState().touchThread(threadId, {
      ...(isFirstMessage ? { title: titleFromFirstMessage(summary) } : {}),
      preview: previewOf(chosen.text),
    });

    await Promise.all([
      messageRepo.upsert(userMessage).catch((e) => logger.error('compare save failed', e)),
      messageRepo.upsert(reply).catch((e) => logger.error('compare save failed', e)),
    ]);
  },

  discardComparison() {
    controller?.abort();
    controller = null;
    const comparison = get().comparison;
    if (comparison) pendingAttachments.delete(comparison.threadId);
    set({ comparison: null });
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

  branchFrom(threadId, messageId) {
    const messages = get().messages[threadId] ?? [];
    const cut = messages.findIndex((message) => message.id === messageId);
    if (cut === -1) return null;

    const slice = messages.slice(0, cut + 1);
    const branchId = createId('thr');

    /**
     * New message ids, same everything else — including each attachment row,
     * which keeps the same `path` and so points at the same file on disk.
     * Nothing is copied on disk: deleting either thread now checks whether the
     * other still refers to the file (see threadStore.remove).
     */
    const copied: Message[] = slice.map((message) => ({
      ...message,
      id: createId('msg'),
      threadId: branchId,
      attachments: message.attachments.map((attachment) => ({
        ...attachment,
        id: createId('att'),
      })),
    }));

    const threadStore = useThreadStore.getState();
    const parent = threadStore.threads.find((thread) => thread.id === threadId);

    threadStore.setPendingBranch(branchId, threadId);
    // A branch inherits its parent's project: it is the same piece of work.
    if (parent?.projectId) threadStore.setPendingProject(branchId, parent.projectId);

    set((state) => ({
      messages: { ...state.messages, [branchId]: copied },
      hydratedThreads: { ...state.hydratedThreads, [branchId]: true },
    }));

    threadStore.ensureThread(branchId);
    threadStore.touchThread(branchId, {
      title: branchTitle(parent?.title, slice),
      preview: previewOf(slice[slice.length - 1].text),
    });

    for (const message of copied) {
      void messageRepo.upsert(message).catch((error) =>
        logger.error('branch message save failed', error)
      );
    }

    haptics.tap();
    return branchId;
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
