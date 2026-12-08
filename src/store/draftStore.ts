import { create } from 'zustand';

type DraftState = {
  /** Composer text waiting for a thread that may not be on screen yet. */
  drafts: Record<string, string>;
  setDraft: (threadId: string, text: string) => void;
  /** Reads a draft and clears it, so it is never applied twice. */
  takeDraft: (threadId: string) => string | null;
};

/**
 * Text handed to a chat before its composer exists.
 *
 * Needed because sharing into the app, or starting a chat from a quote,
 * navigates to a thread id whose screen has not mounted. Not persisted: a
 * draft that outlived the app would reappear days later with no explanation
 * of where it came from.
 */
export const useDraftStore = create<DraftState>((set, get) => ({
  drafts: {},

  setDraft(threadId, text) {
    set((state) => ({ drafts: { ...state.drafts, [threadId]: text } }));
  },

  takeDraft(threadId) {
    const text = get().drafts[threadId];
    if (text === undefined) return null;
    set((state) => {
      const { [threadId]: _taken, ...rest } = state.drafts;
      return { drafts: rest };
    });
    return text;
  },
}));
