import { create } from 'zustand';

import type { Thread } from '@/features/chat/types';
import { messageRepo } from '@/db/repositories/messageRepo';
import { threadRepo } from '@/db/repositories/threadRepo';
import { deleteAttachmentFiles } from '@/lib/attachmentFiles';
import { logger } from '@/lib/logger';

type ThreadState = {
  threads: Thread[];
  hydrated: boolean;
  searchQuery: string;

  hydrate: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  /** Creates the thread row if this id has none yet. Called on the first message. */
  ensureThread: (id: string) => Thread;
  touchThread: (id: string, patch: Partial<Pick<Thread, 'title' | 'preview'>>) => void;
  rename: (id: string, title: string) => void;
  togglePin: (id: string) => void;
  remove: (id: string) => Promise<void>;
};

const sortThreads = (threads: Thread[]) =>
  [...threads].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });

export const useThreadStore = create<ThreadState>((set, get) => ({
  threads: [],
  hydrated: false,
  searchQuery: '',

  async hydrate() {
    try {
      const threads = await threadRepo.list();
      set({ threads: sortThreads(threads), hydrated: true });
    } catch (error) {
      logger.error('thread hydrate failed', error);
      set({ hydrated: true });
    }
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  /**
   * A new chat is only an id until the user actually says something: the row is
   * created here, on the first message. Writing it up front would leave an
   * empty "New chat" sitting in Recents every time someone opened the app.
   */
  ensureThread(id) {
    const existing = get().threads.find((thread) => thread.id === id);
    if (existing) return existing;

    const now = Date.now();
    const thread: Thread = {
      id,
      title: 'New chat',
      preview: '',
      createdAt: now,
      updatedAt: now,
      pinned: false,
    };
    set((state) => ({ threads: sortThreads([thread, ...state.threads]) }));
    void threadRepo.upsert(thread).catch((e) => logger.error('thread save failed', e));
    return thread;
  },

  touchThread(id, patch) {
    set((state) => ({
      threads: sortThreads(
        state.threads.map((thread) =>
          thread.id === id ? { ...thread, ...patch, updatedAt: Date.now() } : thread
        )
      ),
    }));
    const updated = get().threads.find((thread) => thread.id === id);
    if (updated) void threadRepo.upsert(updated).catch(() => {});
  },

  rename(id, title) {
    get().touchThread(id, { title: title.trim() || 'New chat' });
  },

  togglePin(id) {
    set((state) => ({
      threads: sortThreads(
        state.threads.map((thread) =>
          thread.id === id ? { ...thread, pinned: !thread.pinned } : thread
        )
      ),
    }));
    const updated = get().threads.find((thread) => thread.id === id);
    if (updated) void threadRepo.upsert(updated).catch(() => {});
  },

  async remove(id) {
    set((state) => ({ threads: state.threads.filter((thread) => thread.id !== id) }));

    // Rows cascade from the thread, but the files on disk do not: without this
    // every deleted chat would leave its photos behind forever.
    try {
      deleteAttachmentFiles(await messageRepo.listAttachmentsByThread(id));
    } catch (error) {
      logger.error('attachment cleanup failed', error);
    }

    await threadRepo.remove(id).catch((e) => logger.error('thread delete failed', e));
  },
}));
