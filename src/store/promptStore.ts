import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createId } from '@/lib/id';
import { normaliseName } from '@/features/prompts/slash';

export type SavedPrompt = {
  id: string;
  /** The word after the slash. Lowercase, no spaces. */
  name: string;
  description: string;
  /** Blanks are written [like this]. */
  body: string;
  createdAt: number;
};

/**
 * Three to start with, so the feature explains itself the first time someone
 * types a slash. They are examples, not defaults to respect: every one can be
 * edited or deleted, and `seeded` makes sure a deleted one does not come back.
 */
const STARTERS: Omit<SavedPrompt, 'id' | 'createdAt'>[] = [
  {
    name: 'standup',
    description: 'Three lines from notes, blockers flagged',
    body: 'Write my standup from these notes: three lines, no preamble, flag anything blocked.\n\n[paste your notes]',
  },
  {
    name: 'review',
    description: 'Check a diff against our style rules',
    body: 'Review this diff for [what to look for]. Point at lines. Skip anything you would call a nit.\n\n[paste the diff]',
  },
  {
    name: 'ticket',
    description: 'Turn a bug into a ticket description',
    body: 'Turn this into a ticket: a one-line summary, steps to reproduce, expected and actual.\n\n[describe the bug]',
  },
];

type PromptState = {
  prompts: SavedPrompt[];
  /** Set once the starters have been written, so deleting them is permanent. */
  seeded: boolean;
  hydrated: boolean;

  create: (patch?: Partial<Omit<SavedPrompt, 'id' | 'createdAt'>>) => SavedPrompt;
  update: (id: string, patch: Partial<Omit<SavedPrompt, 'id' | 'createdAt'>>) => void;
  remove: (id: string) => void;
};

/** Keeps two prompts from answering to the same slash word. */
function uniqueName(prompts: SavedPrompt[], wanted: string, exceptId?: string): string {
  const base = normaliseName(wanted) || 'prompt';
  const taken = new Set(
    prompts.filter((prompt) => prompt.id !== exceptId).map((prompt) => prompt.name)
  );
  if (!taken.has(base)) return base;
  for (let suffix = 2; suffix < 100; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export const usePromptStore = create<PromptState>()(
  persist(
    (set, get) => ({
      prompts: [],
      seeded: false,
      hydrated: false,

      create(patch = {}) {
        const prompt: SavedPrompt = {
          id: createId('prm'),
          name: uniqueName(get().prompts, patch.name ?? 'prompt'),
          description: patch.description ?? '',
          body: patch.body ?? '',
          createdAt: Date.now(),
        };
        set((state) => ({ prompts: [...state.prompts, prompt] }));
        return prompt;
      },

      update(id, patch) {
        set((state) => ({
          prompts: state.prompts.map((prompt) =>
            prompt.id === id
              ? {
                  ...prompt,
                  ...patch,
                  ...(patch.name === undefined
                    ? {}
                    : { name: uniqueName(state.prompts, patch.name, id) }),
                }
              : prompt
          ),
        }));
      },

      remove(id) {
        set((state) => ({ prompts: state.prompts.filter((prompt) => prompt.id !== id) }));
      },
    }),
    {
      name: 'vegarey.prompts',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ prompts, seeded }) => ({ prompts, seeded }),
    }
  )
);

function finishHydration() {
  const state = usePromptStore.getState();
  if (!state.seeded) {
    usePromptStore.setState({
      seeded: true,
      prompts: STARTERS.map((starter) => ({
        ...starter,
        id: createId('prm'),
        createdAt: Date.now(),
      })),
    });
  }
  usePromptStore.setState({ hydrated: true });
}

usePromptStore.persist.onFinishHydration(finishHydration);
if (usePromptStore.persist.hasHydrated()) finishHydration();
