import { splitSegments } from './selection';
import type { Message } from './types';

/**
 * When a thread is worth summarising, and whether the summary on hand still
 * describes it. Pure, because the alternative is a feature that fires a model
 * request at the wrong moment and nobody can say why.
 */

export const CATCH_UP = {
  /** Below this, scrolling up is faster than reading a summary. */
  minMessages: 12,
  /**
   * How long the thread has to have been idle. A conversation you were in five
   * minutes ago does not need catching up on, however long it is.
   */
  minIdleMs: 6 * 60 * 60 * 1000,
} as const;

export type CatchUpEntry = {
  /** The three lines, as they came back. */
  bullets: string[];
  /** The last message the summary covers, so growth can be detected. */
  uptoMessageId: string;
  createdAt: number;
  /** True once dismissed for this state of the thread. */
  dismissed: boolean;
};

export type CatchUpVerdict =
  /** Thread is short, recent, or already caught up with. */
  | { kind: 'none' }
  /** Worth summarising and there is nothing usable on hand. */
  | { kind: 'generate' }
  /** Show these. */
  | { kind: 'show'; entry: CatchUpEntry };

export function catchUpVerdict(
  messages: Message[],
  entry: CatchUpEntry | undefined,
  now = Date.now()
): CatchUpVerdict {
  if (messages.length < CATCH_UP.minMessages) return { kind: 'none' };

  const last = messages[messages.length - 1];

  // A summary that covers the whole thread as it stands is current, and its
  // dismissal stands too. Once the thread grows past it, both are stale.
  const current = entry?.uptoMessageId === last.id;
  if (current) {
    return entry.dismissed ? { kind: 'none' } : { kind: 'show', entry };
  }

  if (now - last.createdAt < CATCH_UP.minIdleMs) return { kind: 'none' };

  // Never summarise a thread mid-reply: the last turn is still arriving.
  if (last.status === 'streaming') return { kind: 'none' };

  return { kind: 'generate' };
}

/** How many messages sit above the fold once the card is shown. */
export function earlierCount(messages: Message[]): number {
  // The card stands in for everything but the last exchange, which is what the
  // reader will scroll to anyway.
  return Math.max(messages.length - 2, 0);
}

/**
 * Turns whatever the model sent back into exactly the three lines the card has
 * room for.
 *
 * Models answer this with bullets, numbers, prose, or a preamble nobody asked
 * for. The card has a fixed shape, so this is where that is imposed.
 */
export function toBullets(raw: string, limit = 3): string[] {
  const lines = raw
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*+•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line.length > 0)
    // Drop a lead-in like "Here's where you left off:" — it is not one of the
    // three things, and it would take one of the three slots.
    .filter((line) => !/^(here(?:'s| is)|summary|sure|certainly)\b/i.test(line))
    .filter((line) => !line.endsWith(':'));

  // Two or more lines means the model gave this a shape; respect it.
  if (lines.length > 1) return lines.slice(0, limit);

  // One line, or none, means prose. Cut it into sentences instead.
  // splitSegments rather than a lookbehind regex, which Hermes has not always
  // supported, and it already knows not to cut "e.g." in half.
  return splitSegments(lines[0] ?? raw)
    .map((segment) => segment.text)
    .slice(0, limit);
}
