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
  | { kind: 'thread'; id: string; thread: Thread };

export function toRows(sections: ThreadSection[]): ThreadListRow[] {
  return sections.flatMap((section) => [
    { kind: 'header' as const, id: `h_${section.title}`, title: section.title },
    ...section.data.map((thread) => ({ kind: 'thread' as const, id: thread.id, thread })),
  ]);
}
