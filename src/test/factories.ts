import type { Message, Project, Thread } from '@/features/chat/types';

/**
 * Builders for tests. They exist so adding a field to a domain type is a
 * one-line change here instead of an edit in every suite — and so a test only
 * states the fields it is actually about.
 */

export const makeThread = (patch: Partial<Thread> = {}): Thread => ({
  id: 'thr_1',
  title: 'A chat',
  preview: '',
  createdAt: 0,
  updatedAt: 0,
  pinned: false,
  projectId: null,
  branchedFromId: null,
  ...patch,
});

export const makeMessage = (patch: Partial<Message> = {}): Message => ({
  id: 'msg_1',
  threadId: 'thr_1',
  role: 'user',
  text: 'Hello',
  attachments: [],
  createdAt: 0,
  status: 'complete',
  model: null,
  context: null,
  ...patch,
});

export const makeProject = (patch: Partial<Project> = {}): Project => ({
  id: 'prj_1',
  name: 'A project',
  instructions: '',
  createdAt: 0,
  updatedAt: 0,
  ...patch,
});
