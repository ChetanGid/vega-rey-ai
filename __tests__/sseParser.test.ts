/**
 * Exercises the SSE parser against a fake ReadableStream, which is the part of
 * the streaming path most likely to break when a backend changes shape.
 */
import { streamSse } from '@/api/stream';

jest.mock('expo/fetch', () => ({
  fetch: jest.fn(),
}));

const { fetch: mockFetch } = jest.requireMock('expo/fetch') as { fetch: jest.Mock };

const streamOf = (chunks: string[]) => {
  const encoder = new TextEncoder();
  let index = 0;
  return {
    getReader: () => ({
      read: async () =>
        index < chunks.length
          ? { done: false, value: encoder.encode(chunks[index++]) }
          : { done: true, value: undefined },
      releaseLock: () => {},
    }),
  };
};

const respondWith = (chunks: string[], ok = true, status = 200) => {
  mockFetch.mockResolvedValueOnce({ ok, status, body: streamOf(chunks) });
};

const collect = async () => {
  const events = [];
  for await (const event of streamSse('https://example.test/stream', {
    headers: {},
    body: {},
  })) {
    events.push(event);
  }
  return events;
};

describe('streamSse', () => {
  it('yields deltas and stops at [DONE]', async () => {
    respondWith([
      'data: {"delta":"Hel"}\n\n',
      'data: {"delta":"lo"}\n\n',
      'data: [DONE]\n\n',
    ]);

    const events = await collect();
    expect(events).toEqual([
      { type: 'delta', text: 'Hel' },
      { type: 'delta', text: 'lo' },
    ]);
  });

  it('reassembles events split across chunk boundaries', async () => {
    respondWith(['data: {"del', 'ta":"split"}\n\n', 'data: [DONE]\n\n']);
    expect(await collect()).toEqual([{ type: 'delta', text: 'split' }]);
  });

  it('reads the OpenAI-style choices shape', async () => {
    respondWith(['data: {"choices":[{"delta":{"content":"hi"}}]}\n\n', 'data: [DONE]\n\n']);
    expect(await collect()).toEqual([{ type: 'delta', text: 'hi' }]);
  });

  it('surfaces an error payload and stops', async () => {
    respondWith(['data: {"error":"rate limited"}\n\n', 'data: {"delta":"never"}\n\n']);
    expect(await collect()).toEqual([{ type: 'error', message: 'rate limited' }]);
  });

  it('reports a failed response', async () => {
    respondWith([], false, 503);
    expect(await collect()).toEqual([
      { type: 'error', message: 'Request failed (503)' },
    ]);
  });

  it('ignores comments and blank lines', async () => {
    respondWith([': keep-alive\n\n', 'data: {"delta":"x"}\n\n', 'data: [DONE]\n\n']);
    expect(await collect()).toEqual([{ type: 'delta', text: 'x' }]);
  });
});
