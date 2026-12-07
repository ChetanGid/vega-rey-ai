import { fetch as streamingFetch } from 'expo/fetch';

import type { StreamEvent } from '@/features/chat/types';
import { logger } from '@/lib/logger';
import { streamChunkSchema, textFromChunk } from './schemas';

const EVENT_SEPARATOR = '\n\n';

/**
 * Reads a Server-Sent Events response and yields deltas as they land.
 *
 * React Native's global fetch buffers the whole body, so token-by-token
 * streaming needs expo/fetch, whose response.body is a real ReadableStream.
 */
export async function* streamSse(
  url: string,
  init: { headers: Record<string, string>; body: unknown; signal?: AbortSignal }
): AsyncGenerator<StreamEvent> {
  const response = await streamingFetch(url, {
    method: 'POST',
    headers: { ...init.headers, Accept: 'text/event-stream' },
    body: JSON.stringify(init.body),
    signal: init.signal,
  });

  if (!response.ok) {
    yield { type: 'error', message: `Request failed (${response.status})` };
    return;
  }
  if (!response.body) {
    yield { type: 'error', message: 'Response had no body stream' };
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // SSE events are separated by a blank line.
      let boundary = buffer.indexOf(EVENT_SEPARATOR);
      while (boundary !== -1) {
        const rawEvent = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + EVENT_SEPARATOR.length);
        boundary = buffer.indexOf(EVENT_SEPARATOR);

        for (const event of parseEvent(rawEvent)) {
          // 'done' and 'error' are both terminal: nothing after them is read.
          if (event.type === 'done') return;
          yield event;
          if (event.type === 'error') return;
        }
      }
    }

    // Whatever is left over without a trailing blank line.
    for (const event of parseEvent(buffer)) {
      if (event.type === 'done') return;
      yield event;
      if (event.type === 'error') return;
    }
    yield { type: 'done' };
  } finally {
    reader.releaseLock?.();
  }
}

function* parseEvent(raw: string): Generator<StreamEvent> {
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(':')) continue;
    if (!trimmed.startsWith('data:')) continue;

    const payload = trimmed.slice('data:'.length).trim();
    if (!payload) continue;
    if (payload === '[DONE]') {
      yield { type: 'done' };
      return;
    }

    let json: unknown;
    try {
      json = JSON.parse(payload);
    } catch {
      // Some backends send bare text rather than JSON.
      logger.debug('non-JSON SSE payload');
      yield { type: 'delta', text: payload };
      continue;
    }

    const parsed = streamChunkSchema.safeParse(json);
    if (!parsed.success) continue;

    if (parsed.data.error) {
      yield { type: 'error', message: parsed.data.error };
      return;
    }

    const text = textFromChunk(parsed.data);
    if (text) yield { type: 'delta', text };

    if (parsed.data.done) {
      yield { type: 'done' };
      return;
    }
  }
}
