import { groupThreadsByDate, toRows } from '@/features/threads/utils/groupThreadsByDate';
import type { Thread } from '@/features/chat/types';
import { makeThread } from '@/test/factories';

const DAY = 86_400_000;
const NOW = new Date('2026-06-15T12:00:00Z').getTime();

const thread = (id: string, updatedAt: number, pinned = false): Thread =>
  makeThread({ id, title: id, createdAt: updatedAt, updatedAt, pinned });

describe('groupThreadsByDate', () => {
  it('puts pinned threads in their own section first', () => {
    const sections = groupThreadsByDate(
      [thread('a', NOW), thread('b', NOW - 10 * DAY, true)],
      NOW
    );
    expect(sections[0].title).toBe('Pinned');
    expect(sections[0].data.map((t) => t.id)).toEqual(['b']);
  });

  it('buckets by recency', () => {
    const sections = groupThreadsByDate(
      [
        thread('today', NOW),
        thread('yesterday', NOW - DAY),
        thread('thisWeek', NOW - 4 * DAY),
        thread('thisMonth', NOW - 20 * DAY),
        thread('ancient', NOW - 400 * DAY),
      ],
      NOW
    );
    expect(sections.map((s) => s.title)).toEqual([
      'Today',
      'Yesterday',
      'Previous 7 days',
      'Previous 30 days',
      'Older',
    ]);
  });

  it('drops empty sections', () => {
    const sections = groupThreadsByDate([thread('only', NOW)], NOW);
    expect(sections).toHaveLength(1);
  });

  it('flattens to header + thread rows', () => {
    const rows = toRows(groupThreadsByDate([thread('a', NOW)], NOW));
    expect(rows.map((r) => r.kind)).toEqual(['header', 'thread']);
  });
});
