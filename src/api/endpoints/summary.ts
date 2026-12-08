import { env } from '@/config/env';
import { toBullets } from '@/features/chat/catchUp';
import { splitSegments } from '@/features/chat/selection';
import type { Message } from '@/features/chat/types';
import { streamReply } from './chat';

const INSTRUCTION = [
  'Summarise this conversation for someone returning to it after a few days.',
  'Exactly three lines, each on its own line, no bullets and no preamble:',
  '1. what was established,',
  '2. what was decided,',
  '3. what is still open.',
  'Write in the second person. No more than 25 words a line.',
].join(' ');

export type SummaryArgs = {
  threadId: string;
  messages: Message[];
  model: string;
  signal?: AbortSignal;
};

/**
 * Three lines describing where a thread was left.
 *
 * Goes out through the same streaming endpoint as a reply, collected rather
 * than shown token by token: a summary that types itself out is a summary you
 * have to wait for before you can decide whether you needed it.
 */
export async function summariseThread(args: SummaryArgs): Promise<string[]> {
  if (env.mockMode) return mockSummary(args.messages);

  const asked: Pick<Message, 'role' | 'text' | 'attachments'>[] = [
    ...args.messages.map(({ role, text, attachments }) => ({ role, text, attachments })),
    { role: 'user' as const, text: INSTRUCTION, attachments: [] },
  ];

  let collected = '';
  for await (const event of streamReply({
    threadId: args.threadId,
    messages: asked,
    model: args.model,
    signal: args.signal,
  })) {
    if (event.type === 'delta') collected += event.text;
    else if (event.type === 'error') throw new Error(event.message);
    else break;
  }

  return toBullets(collected);
}

/** First sentence of the last substantial reply, if there is one. */
const openingSentence = (text: string): string | null =>
  splitSegments(text).find((segment) => segment.kind === 'sentence')?.text ?? null;

/**
 * With no backend, an extractive summary from the thread itself.
 *
 * Deliberately says where each line came from rather than inventing a
 * decision. Guessing at "what you decided" from text nobody analysed would be
 * the one thing a catch-up card must never do.
 */
function mockSummary(messages: Message[]): string[] {
  const asks = messages.filter((message) => message.role === 'user' && message.text);
  const replies = messages.filter((message) => message.role === 'assistant' && message.text);

  const lines: string[] = [];

  const firstAsk = asks[0]?.text;
  if (firstAsk) lines.push(`You opened with: ${trim(firstAsk)}`);

  const lastReply = replies[replies.length - 1]?.text;
  const point = lastReply ? openingSentence(lastReply) : null;
  if (point) lines.push(`The last reply began: ${trim(point)}`);

  const lastAsk = asks[asks.length - 1]?.text;
  if (lastAsk && lastAsk !== firstAsk) lines.push(`You last asked: ${trim(lastAsk)}`);

  // Nothing to lift means nothing to show. A card carrying only the caveat
  // below would be noise dressed as a summary, and the caller treats an empty
  // result as a failure, which is what it is.
  if (lines.length === 0) return [];

  // The caveat is the point, not a footnote, so it is never the line that gets
  // cut when the thread happened to fill all three slots.
  return [
    ...lines.slice(0, 3),
    'No backend is configured, so this is lifted from the thread, not written about it.',
  ];
}

const trim = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > 90 ? `${flat.slice(0, 90).trimEnd()}…` : flat;
};
