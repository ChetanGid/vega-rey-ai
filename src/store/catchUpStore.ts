import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { summariseThread } from '@/api/endpoints/summary';
import type { CatchUpEntry } from '@/features/chat/catchUp';
import type { Message } from '@/features/chat/types';
import { logger } from '@/lib/logger';
import { useSettingsStore } from './settingsStore';

type CatchUpState = {
  /** By thread id. One summary per thread; a newer one replaces it. */
  entries: Record<string, CatchUpEntry>;
  /** Thread ids with a summary request in flight. */
  pending: Record<string, true>;
  /** Thread ids whose last attempt failed, so the card can say so. */
  failed: Record<string, true>;
  /**
   * Hidden for this session only. Used when there is no summary to record a
   * dismissal against — a failed attempt the reader waved away.
   */
  hidden: Record<string, true>;

  generate: (threadId: string, messages: Message[]) => Promise<void>;
  dismiss: (threadId: string) => void;
  hide: (threadId: string) => void;
  forget: (threadId: string) => void;
};

export const useCatchUpStore = create<CatchUpState>()(
  persist(
    (set, get) => ({
      entries: {},
      pending: {},
      failed: {},
      hidden: {},

      async generate(threadId, messages) {
        if (get().pending[threadId] || messages.length === 0) return;

        const last = messages[messages.length - 1];
        set((state) => ({
          pending: { ...state.pending, [threadId]: true },
          failed: omit(state.failed, threadId),
        }));

        try {
          const bullets = await summariseThread({
            threadId,
            messages,
            model: useSettingsStore.getState().model,
          });

          if (bullets.length === 0) throw new Error('summary came back empty');

          set((state) => ({
            entries: {
              ...state.entries,
              [threadId]: {
                bullets,
                uptoMessageId: last.id,
                createdAt: Date.now(),
                dismissed: false,
              },
            },
            pending: omit(state.pending, threadId),
          }));
        } catch (error) {
          logger.error('catch-up summary failed', error);
          set((state) => ({
            pending: omit(state.pending, threadId),
            failed: { ...state.failed, [threadId]: true },
          }));
        }
      },

      /**
       * Dismissal is recorded against the summary, not the thread, so it holds
       * until the conversation moves on and then lapses with it.
       */
      dismiss(threadId) {
        set((state) => {
          const entry = state.entries[threadId];
          if (!entry) return state;
          return {
            entries: { ...state.entries, [threadId]: { ...entry, dismissed: true } },
          };
        });
      },

      hide(threadId) {
        set((state) => ({ hidden: { ...state.hidden, [threadId]: true } }));
      },

      forget(threadId) {
        set((state) => ({
          entries: omit(state.entries, threadId),
          pending: omit(state.pending, threadId),
          failed: omit(state.failed, threadId),
          hidden: omit(state.hidden, threadId),
        }));
      },
    }),
    {
      name: 'vegarey.catchup',
      storage: createJSONStorage(() => AsyncStorage),
      // Only the summaries outlive the session. A request in flight and a
      // failure both belong to the attempt that made them.
      partialize: ({ entries }) => ({ entries }),
    }
  )
);

function omit<T>(record: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _dropped, ...rest } = record;
  return rest;
}
