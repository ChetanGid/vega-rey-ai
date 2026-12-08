import type { Thread } from '@/features/chat/types';
import { startOfDay } from '@/lib/dateFormat';

export type ThreadSection = { title: string; data: Thread[] };

const DAY = 86_400_000;

/** Pinned first, then Today / Yesterday / Previous 7 days / Previous 30 days / Older. */
export function groupThreadsByDate(threads: Thread[], now = Date.now()): ThreadSection[] {
  const today = startOfDay(now);

  const buckets: ThreadSection[] = [
    { title: 'Pinned', data: [] },
    { title: 'Today', data: [] },
    { title: 'Yesterday', data: [] },
    { title: 'Previous 7 days', data: [] },
    { title: 'Previous 30 days', data: [] },
    { title: 'Older', data: [] },
  ];

  for (const thread of threads) {
    if (thread.pinned) {
      buckets[0].data.push(thread);
      continue;
    }
    const day = startOfDay(thread.updatedAt);
    if (day >= today) buckets[1].data.push(thread);
    else if (day >= today - DAY) buckets[2].data.push(thread);
    else if (day >= today - 7 * DAY) buckets[3].data.push(thread);
    else if (day >= today - 30 * DAY) buckets[4].data.push(thread);
    else buckets[5].data.push(thread);
  }

  return buckets.filter((bucket) => bucket.data.length > 0);
}

/** Flattens sections into a single list FlashList can render with sticky-ish headers. */
export type ThreadListRow =
  | { kind: 'header'; id: string; title: string }
  | { kind: 'thread'; id: string; thread: Thread; depth: number };

/** How far a branch is indented before the indent stops growing. */
export const MAX_DEPTH = 2;

/**
 * Puts each branch directly under the chat it came from, indented.
 *
 * Only within one section: a branch whose parent landed in a different bucket,
 * or whose parent has been deleted, is listed at the top level where the date
 * grouping put it. Moving it across a date heading to sit under its parent
 * would put a chat from today under "Previous 7 days", which is worse than
 * losing the indent.
 */
function nest(threads: Thread[]): { thread: Thread; depth: number }[] {
  const present = new Set(threads.map((thread) => thread.id));

  const childrenOf = new Map<string, Thread[]>();
  const roots: Thread[] = [];

  for (const thread of threads) {
    const parentId = thread.branchedFromId;
    if (parentId && present.has(parentId) && parentId !== thread.id) {
      const siblings = childrenOf.get(parentId);
      if (siblings) siblings.push(thread);
      else childrenOf.set(parentId, [thread]);
    } else {
      roots.push(thread);
    }
  }

  const out: { thread: Thread; depth: number }[] = [];
  // Iterative, and guarded by `seen`: a cycle in branchedFromId — which no
  // code path creates, but a hand-edited database could — would otherwise
  // hang the drawer rather than just look wrong.
  const seen = new Set<string>();

  const walk = (thread: Thread, depth: number) => {
    if (seen.has(thread.id)) return;
    seen.add(thread.id);
    out.push({ thread, depth });
    for (const child of childrenOf.get(thread.id) ?? []) {
      walk(child, Math.min(depth + 1, MAX_DEPTH));
    }
  };

  for (const root of roots) walk(root, 0);
  // Anything a cycle kept out of the walk still has to be reachable.
  for (const thread of threads) if (!seen.has(thread.id)) walk(thread, 0);

  return out;
}

export function toRows(sections: ThreadSection[]): ThreadListRow[] {
  return sections.flatMap((section) => [
    { kind: 'header' as const, id: `h_${section.title}`, title: section.title },
    ...nest(section.data).map(({ thread, depth }) => ({
      kind: 'thread' as const,
      id: thread.id,
      thread,
      depth,
    })),
  ]);
}
