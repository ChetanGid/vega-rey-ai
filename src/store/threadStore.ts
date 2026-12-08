import { create } from 'zustand';

import type { Thread } from '@/features/chat/types';
import { messageRepo } from '@/db/repositories/messageRepo';
import { threadRepo } from '@/db/repositories/threadRepo';
import { deleteAttachmentFiles, unsharedAttachments } from '@/lib/attachmentFiles';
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
  /** Files a chat under a project, or unfiles it with null. */
  setProject: (id: string, projectId: string | null) => void;
  /**
   * Remembers which project a not-yet-created chat belongs to. "New chat in
   * this project" navigates to an id that has no row yet, so the project has
   * to be held until the first message creates one.
   */
  setPendingProject: (threadId: string, projectId: string) => void;
  /** Same idea for a branch: which thread the new one was split off. */
  setPendingBranch: (threadId: string, parentId: string) => void;
  /** Called after a project is deleted: its chats stay, unfiled. */
  clearProject: (projectId: string) => void;
  remove: (id: string) => Promise<void>;
};

/**
 * Intent recorded for a thread id before its row exists. Kept outside the
 * store because these are not state anything renders — they are consumed once,
 * by ensureThread, and a Map here avoids a re-render for a value no screen
 * reads.
 */
const pendingProjects = new Map<string, string>();
const pendingBranches = new Map<string, string>();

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
      projectId: pendingProjects.get(id) ?? null,
      branchedFromId: pendingBranches.get(id) ?? null,
    };
    pendingProjects.delete(id);
    pendingBranches.delete(id);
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

  setPendingProject(threadId, projectId) {
    pendingProjects.set(threadId, projectId);
  },

  setPendingBranch(threadId, parentId) {
    pendingBranches.set(threadId, parentId);
  },

  setProject(id, projectId) {
    set((state) => ({
      threads: state.threads.map((thread) =>
        thread.id === id ? { ...thread, projectId } : thread
      ),
    }));
    const updated = get().threads.find((thread) => thread.id === id);
    if (updated) void threadRepo.upsert(updated).catch(() => {});
  },

  /**
   * Mirrors the database's ON DELETE SET NULL in memory. Without this the
   * drawer would still show the chats as filed under a project that is gone,
   * until the next launch re-read them.
   */
  clearProject(projectId) {
    set((state) => ({
      threads: state.threads.map((thread) =>
        thread.projectId === projectId ? { ...thread, projectId: null } : thread
      ),
    }));
  },

  async remove(id) {
    set((state) => ({ threads: state.threads.filter((thread) => thread.id !== id) }));

    // Rows cascade from the thread, but the files on disk do not: without this
    // every deleted chat would leave its photos behind forever. Files a branch
    // shares with another thread are left alone — the copy of a message that
    // branching makes points at the same bytes.
    try {
      const [own, elsewhere] = await Promise.all([
        messageRepo.listAttachmentsByThread(id),
        messageRepo.storedPathsOutsideThread(id),
      ]);
      deleteAttachmentFiles(unsharedAttachments(own, elsewhere));
    } catch (error) {
      logger.error('attachment cleanup failed', error);
    }

    await threadRepo.remove(id).catch((e) => logger.error('thread delete failed', e));
  },
}));
