import { useCallback, useEffect } from 'react';

import { useCatchUpStore } from '@/store/catchUpStore';
import { catchUpVerdict, earlierCount, type CatchUpEntry } from '../catchUp';
import type { Message } from '../types';

export type CatchUpView =
  | { kind: 'none' }
  | { kind: 'working' }
  | { kind: 'failed' }
  | { kind: 'summary'; entry: CatchUpEntry; earlier: number };

/**
 * Decides whether this thread gets a catch-up card, and asks for the summary
 * when it does.
 *
 * The request fires on its own rather than behind a button, because the card
 * is the feature — but only through catchUpVerdict's gate, which keeps it to
 * long threads that have genuinely gone quiet. A failed attempt is never
 * retried automatically: the card offers Retry instead, so a dead backend
 * cannot turn into a request loop.
 */
export function useCatchUp(threadId: string, messages: Message[]): CatchUpView {
  const entry = useCatchUpStore((state) => state.entries[threadId]);
  const pending = useCatchUpStore((state) => Boolean(state.pending[threadId]));
  const failed = useCatchUpStore((state) => Boolean(state.failed[threadId]));
  const hidden = useCatchUpStore((state) => Boolean(state.hidden[threadId]));
  const generate = useCatchUpStore((state) => state.generate);

  const verdict = catchUpVerdict(messages, entry);
  const wanted = verdict.kind === 'generate' && !pending && !failed && !hidden;

  useEffect(() => {
    if (wanted) void generate(threadId, messages);
    // `messages` is deliberately out of the dependency list: it changes on
    // every token of every reply, and `wanted` already captures the only thing
    // about it that matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generate, threadId, wanted]);

  if (hidden) return { kind: 'none' };
  if (verdict.kind === 'show') {
    return { kind: 'summary', entry: verdict.entry, earlier: earlierCount(messages) };
  }
  if (verdict.kind === 'none') return { kind: 'none' };
  if (pending) return { kind: 'working' };
  if (failed) return { kind: 'failed' };
  return { kind: 'working' };
}

/** The actions the card needs, bound to one thread. */
export function useCatchUpActions(threadId: string, messages: Message[]) {
  const dismissAction = useCatchUpStore((state) => state.dismiss);
  const hideAction = useCatchUpStore((state) => state.hide);
  const generate = useCatchUpStore((state) => state.generate);

  const dismiss = useCallback(() => dismissAction(threadId), [dismissAction, threadId]);
  const hide = useCallback(() => hideAction(threadId), [hideAction, threadId]);
  const retry = useCallback(() => void generate(threadId, messages), [generate, messages, threadId]);

  return { dismiss, hide, retry };
}
