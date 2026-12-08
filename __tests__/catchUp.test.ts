import { CATCH_UP, catchUpVerdict, earlierCount, toBullets } from '@/features/chat/catchUp';
import type { CatchUpEntry } from '@/features/chat/catchUp';
import { makeMessage } from '@/test/factories';

const NOW = new Date('2026-06-15T12:00:00Z').getTime();
const HOUR = 3_600_000;

/** A thread of `count` messages, the last one `agoMs` old. */
const thread = (count: number, agoMs: number, status: 'complete' | 'streaming' = 'complete') =>
  Array.from({ length: count }, (_, index) =>
    makeMessage({
      id: `m${index}`,
      role: index % 2 === 0 ? 'user' : 'assistant',
      createdAt: NOW - agoMs,
      status: index === count - 1 ? status : 'complete',
    })
  );

const entry = (patch: Partial<CatchUpEntry> = {}): CatchUpEntry => ({
  bullets: ['One.', 'Two.', 'Three.'],
  uptoMessageId: 'm19',
  createdAt: NOW - HOUR,
  dismissed: false,
  ...patch,
});

describe('catchUpVerdict', () => {
  it('says nothing for a short thread, however old', () => {
    expect(catchUpVerdict(thread(4, 90 * HOUR), undefined, NOW)).toEqual({ kind: 'none' });
  });

  it('says nothing for a long thread you were just in', () => {
    // The case that makes the feature feel broken: a summary of what you typed
    // two minutes ago.
    expect(catchUpVerdict(thread(20, 5 * 60_000), undefined, NOW)).toEqual({ kind: 'none' });
  });

  it('asks for a summary once a long thread has gone quiet', () => {
    const messages = thread(20, CATCH_UP.minIdleMs + HOUR);
    expect(catchUpVerdict(messages, undefined, NOW)).toEqual({ kind: 'generate' });
  });

  it('never summarises a reply that is still arriving', () => {
    const messages = thread(20, CATCH_UP.minIdleMs + HOUR, 'streaming');
    expect(catchUpVerdict(messages, undefined, NOW)).toEqual({ kind: 'none' });
  });

  it('shows a summary that still covers the whole thread', () => {
    const messages = thread(20, CATCH_UP.minIdleMs + HOUR);
    const verdict = catchUpVerdict(messages, entry(), NOW);

    expect(verdict.kind).toBe('show');
  });

  it('shows a current summary even in a thread you were just in', () => {
    // It was already generated and not dismissed, so hiding it on reopen would
    // throw away work and look like a bug.
    const messages = thread(20, 60_000);
    expect(catchUpVerdict(messages, entry(), NOW).kind).toBe('show');
  });

  it('respects a dismissal', () => {
    const messages = thread(20, CATCH_UP.minIdleMs + HOUR);
    expect(catchUpVerdict(messages, entry({ dismissed: true }), NOW)).toEqual({ kind: 'none' });
  });

  it('asks again once the thread has grown past the summary', () => {
    // And the old dismissal does not carry over: there is new material.
    const messages = thread(22, CATCH_UP.minIdleMs + HOUR);
    expect(catchUpVerdict(messages, entry({ dismissed: true }), NOW)).toEqual({
      kind: 'generate',
    });
  });
});

describe('earlierCount', () => {
  it('counts everything but the last exchange', () => {
    expect(earlierCount(thread(20, 0))).toBe(18);
  });

  it('never goes negative', () => {
    expect(earlierCount([])).toBe(0);
    expect(earlierCount(thread(1, 0))).toBe(0);
  });
});

describe('toBullets', () => {
  it('takes three lines from a bulleted answer', () => {
    expect(
      toBullets('- The bug is in rounding.\n- You chose a flag.\n- Open: the ledger export.')
    ).toEqual(['The bug is in rounding.', 'You chose a flag.', 'Open: the ledger export.']);
  });

  it('strips numbering too', () => {
    expect(toBullets('1. First.\n2) Second.\n3. Third.')).toEqual([
      'First.',
      'Second.',
      'Third.',
    ]);
  });

  it('drops a preamble rather than letting it take a slot', () => {
    expect(
      toBullets("Here's where you left off:\n- One.\n- Two.\n- Three.")
    ).toEqual(['One.', 'Two.', 'Three.']);
  });

  it('keeps only the first three', () => {
    expect(toBullets('- a\n- b\n- c\n- d\n- e')).toHaveLength(3);
  });

  it('falls back to sentences when the model wrote prose', () => {
    expect(toBullets('The bug is in rounding. You chose a flag. The export is open.')).toEqual([
      'The bug is in rounding.',
      'You chose a flag.',
      'The export is open.',
    ]);
  });

  it('gives nothing back for nothing', () => {
    expect(toBullets('')).toEqual([]);
    expect(toBullets('   \n  \n')).toEqual([]);
  });
});

describe('the catch-up store', () => {
  it('records a summary against the message it covers, and lets it lapse', async () => {
    const { useCatchUpStore } = require('@/store/catchUpStore');
    useCatchUpStore.setState({ entries: {}, pending: {}, failed: {}, hidden: {} });

    const messages = thread(20, CATCH_UP.minIdleMs + HOUR);
    await useCatchUpStore.getState().generate('thr_x', messages);

    const stored = useCatchUpStore.getState().entries.thr_x;
    expect(stored.uptoMessageId).toBe(messages[messages.length - 1].id);
    expect(stored.bullets.length).toBeGreaterThan(0);
    expect(stored.dismissed).toBe(false);

    // Dismissed, it stops showing — until the thread moves on.
    useCatchUpStore.getState().dismiss('thr_x');
    expect(catchUpVerdict(messages, useCatchUpStore.getState().entries.thr_x, NOW)).toEqual({
      kind: 'none',
    });
    expect(
      catchUpVerdict(thread(22, CATCH_UP.minIdleMs + HOUR), useCatchUpStore.getState().entries.thr_x, NOW)
    ).toEqual({ kind: 'generate' });
  });

  it('records a failure rather than storing an empty summary', async () => {
    const { useCatchUpStore } = require('@/store/catchUpStore');
    useCatchUpStore.setState({ entries: {}, pending: {}, failed: {}, hidden: {} });

    // An empty thread has nothing to lift a summary from.
    await useCatchUpStore.getState().generate('thr_empty', [
      makeMessage({ id: 'only', role: 'assistant', text: '' }),
    ]);

    expect(useCatchUpStore.getState().entries.thr_empty).toBeUndefined();
    expect(useCatchUpStore.getState().failed.thr_empty).toBe(true);
  });

  it('does nothing when asked for a thread with no messages', async () => {
    const { useCatchUpStore } = require('@/store/catchUpStore');
    useCatchUpStore.setState({ entries: {}, pending: {}, failed: {}, hidden: {} });

    await useCatchUpStore.getState().generate('thr_none', []);
    expect(useCatchUpStore.getState().entries).toEqual({});
    expect(useCatchUpStore.getState().failed).toEqual({});
  });
});
