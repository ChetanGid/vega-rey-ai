import { env } from '@/config/env';
import { MOCK_STREAM } from '@/config/constants';
import type { Attachment, Message, StreamEvent } from '@/features/chat/types';
import { describeAttachments } from '@/lib/describeAttachments';
import { apiUrl, buildHeaders } from '../client';
import { streamSse } from '../stream';

export type SendArgs = {
  threadId: string;
  messages: Pick<Message, 'role' | 'text' | 'attachments'>[];
  model: string;
  /** Project instructions, prepended as a system block. Empty when unfiled. */
  instructions?: string;
  signal?: AbortSignal;
};

/**
 * Attachments go out as metadata only. The bytes live on the device, and
 * handing a model a `file://` path tells it nothing — uploading them needs an
 * endpoint to upload them to, which this app's backend does not have yet. When
 * it does, this is the one place that changes.
 */
const describeForWire = (attachments: Attachment[]) =>
  attachments.map(({ id, kind, name, mimeType, size }) => ({ id, kind, name, mimeType, size }));

/**
 * Yields the assistant reply as it arrives. In mock mode (no EXPO_PUBLIC_API_URL)
 * it streams a locally generated reply, so the whole UI is exercisable offline.
 */
export async function* streamReply(args: SendArgs): AsyncGenerator<StreamEvent> {
  if (env.mockMode) {
    yield* mockStream(args);
    return;
  }

  yield* streamSse(apiUrl('/v1/chat/stream'), {
    headers: await buildHeaders(),
    body: {
      threadId: args.threadId,
      model: args.model,
      ...(args.instructions ? { system: args.instructions } : {}),
      messages: args.messages.map(({ role, text, attachments }) => ({
        role,
        text,
        attachments: describeForWire(attachments),
      })),
    },
    signal: args.signal,
  });
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });

async function* mockStream(args: SendArgs): AsyncGenerator<StreamEvent> {
  const lastUser = [...args.messages].reverse().find((m) => m.role === 'user');
  const reply = composeMockReply(
    lastUser?.text ?? '',
    lastUser?.attachments ?? [],
    args.instructions ?? ''
  );

  try {
    await sleep(380, args.signal); // the pause before the first token
    for (let i = 0; i < reply.length; i += MOCK_STREAM.chunkSize) {
      yield { type: 'delta', text: reply.slice(i, i + MOCK_STREAM.chunkSize) };
      await sleep(MOCK_STREAM.intervalMs, args.signal);
    }
    yield { type: 'done' };
  } catch {
    yield { type: 'done' }; // aborted by the user — not an error
  }
}

function composeMockReply(
  prompt: string,
  attachments: Attachment[],
  instructions: string
): string {
  const topic = prompt.replace(/\s+/g, ' ').trim() || describeAttachments(attachments) || 'that';
  const short = topic.length > 60 ? `${topic.slice(0, 60)}…` : topic;

  const attached =
    attachments.length > 0
      ? [
          ``,
          `You attached ${describeAttachments(attachments).toLowerCase()}:`,
          ...attachments.map((a) => `- \`${a.name}\`${a.mimeType ? ` (${a.mimeType})` : ''}`),
          ``,
          `Mock mode only sees their names and sizes — the files stay on your device until an upload endpoint exists.`,
        ]
      : [];

  // Echoed so the project feature is visibly working without a backend.
  const briefed = instructions
    ? [
        ``,
        `This chat is in a project, so the reply was asked to follow:`,
        ``,
        `> ${instructions.replace(/\s+/g, ' ')}`,
      ]
    : [];

  return [
    `Running in **mock mode** — no backend is configured, so this reply is generated on the device.`,
    ``,
    `You asked about: _${short}_`,
    ...briefed,
    ...attached,
    ``,
    `Three things worth noting:`,
    ``,
    `1. Streaming is real. Each chunk arrives through the same pipeline a live model would use.`,
    `2. This thread is saved to SQLite, so it shows up in Recents and survives a restart.`,
    `3. Set \`EXPO_PUBLIC_API_URL\` in \`.env\` and this path switches to your SSE endpoint untouched.`,
    ``,
    '```ts',
    `const reply = streamReply({ threadId, messages, model });`,
    '```',
    ``,
    `Ask something else and it will stream again.`,
  ].join('\n');
}
