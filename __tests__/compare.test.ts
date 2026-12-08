import {
  comparisonSettled,
  keepableCandidates,
  partnerModel,
  type Comparison,
} from '@/features/chat/compare';
import { MODELS } from '@/config/models';
import { useChatStore } from '@/store/chatStore';
import { useProjectStore } from '@/store/projectStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useThreadStore } from '@/store/threadStore';

jest.mock('@/api/endpoints/chat', () => ({ streamReply: jest.fn() }));

import { streamReply } from '@/api/endpoints/chat';

const mockedStream = streamReply as jest.MockedFunction<typeof streamReply>;

/** A stream whose text names the model that produced it. */
const streamFor = (byModel: Record<string, string>) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (async function* (args: any) {
    yield { type: 'delta' as const, text: byModel[args.model] ?? 'something' };
    yield { type: 'done' as const };
  }) as unknown as typeof streamReply;

beforeEach(() => {
  useProjectStore.setState({ projects: [], hydrated: true });
  useThreadStore.setState({ threads: [], hydrated: true, searchQuery: '' });
  useChatStore.setState({
    messages: {},
    hydratedThreads: {},
    streaming: null,
    streamText: '',
    comparison: null,
    error: null,
  });
  useSettingsStore.setState({ model: MODELS[0].id, compareModels: false });
  mockedStream.mockReset();
});

describe('partnerModel', () => {
  it('picks the next model along, wrapping round', () => {
    expect(partnerModel(MODELS[0].id)).toBe(MODELS[1].id);
    expect(partnerModel(MODELS[MODELS.length - 1].id)).toBe(MODELS[0].id);
  });

  it('never pairs a model with itself', () => {
    for (const model of MODELS) {
      expect(partnerModel(model.id)).not.toBe(model.id);
    }
  });

  it('copes with a model the list has never heard of', () => {
    expect(partnerModel('something-the-backend-added')).toBe(MODELS[0].id);
  });
});

describe('comparison state', () => {
  const comparison = (patch: Partial<Comparison> = {}): Comparison => ({
    threadId: 't',
    prompt: 'Which?',
    attachmentIds: [],
    askedAt: 0,
    candidates: [
      { model: 'a', text: 'One', elapsedMs: 800, status: 'complete', error: null },
      { model: 'b', text: '', elapsedMs: null, status: 'streaming', error: null },
    ],
    ...patch,
  });

  it('is unsettled while either model is still answering', () => {
    expect(comparisonSettled(comparison())).toBe(false);
  });

  it('is settled when one failed and the other finished', () => {
    const both = comparison({
      candidates: [
        { model: 'a', text: 'One', elapsedMs: 800, status: 'complete', error: null },
        { model: 'b', text: '', elapsedMs: 300, status: 'error', error: 'timed out' },
      ],
    });
    expect(comparisonSettled(both)).toBe(true);
    // And only the one that answered can be kept.
    expect(keepableCandidates(both).map((c) => c.model)).toEqual(['a']);
  });

  it('will not offer an empty answer to keep', () => {
    const blank = comparison({
      candidates: [
        { model: 'a', text: '   ', elapsedMs: 10, status: 'complete', error: null },
      ],
    });
    expect(keepableCandidates(blank)).toEqual([]);
  });
});

describe('asking two models', () => {
  it('asks both and holds the answers apart', async () => {
    mockedStream.mockImplementation(
      streamFor({ [MODELS[0].id]: 'Use the API.', [MODELS[1].id]: 'Use the renderer.' })
    );

    await useChatStore
      .getState()
      .sendCompared('thr_c', 'Which one?', [MODELS[0].id, MODELS[1].id]);

    const comparison = useChatStore.getState().comparison;
    expect(comparison?.candidates.map((c) => c.text)).toEqual([
      'Use the API.',
      'Use the renderer.',
    ]);
    expect(comparisonSettled(comparison!)).toBe(true);
  });

  it('writes nothing to the thread until a candidate is kept', async () => {
    mockedStream.mockImplementation(streamFor({}));

    await useChatStore.getState().sendCompared('thr_d', 'Which one?', [
      MODELS[0].id,
      MODELS[1].id,
    ]);

    // The question is held in the comparison, not in the thread: reopening to
    // a question with no answer and no way to get one would be worse.
    expect(useChatStore.getState().messages.thr_d).toBeUndefined();
  });

  it('keeps one answer and discards the other', async () => {
    mockedStream.mockImplementation(
      streamFor({ [MODELS[0].id]: 'The API.', [MODELS[1].id]: 'The renderer.' })
    );

    await useChatStore
      .getState()
      .sendCompared('thr_e', 'Which one?', [MODELS[0].id, MODELS[1].id]);
    await useChatStore.getState().keepCandidate(MODELS[1].id);

    const messages = useChatStore.getState().messages.thr_e ?? [];
    expect(messages.map((m) => [m.role, m.text])).toEqual([
      ['user', 'Which one?'],
      ['assistant', 'The renderer.'],
    ]);
    expect(messages[1].model).toBe(MODELS[1].id);
    // The other answer is gone, not hidden.
    expect(JSON.stringify(messages)).not.toContain('The API.');
    expect(useChatStore.getState().comparison).toBeNull();
  });

  it('names the thread from the kept exchange', async () => {
    mockedStream.mockImplementation(streamFor({}));

    await useChatStore
      .getState()
      .sendCompared('thr_f', 'Why does the rounding fail?', [MODELS[0].id, MODELS[1].id]);
    await useChatStore.getState().keepCandidate(MODELS[0].id);

    const thread = useThreadStore.getState().threads.find((t) => t.id === 'thr_f');
    expect(thread?.title).toBe('Why does the rounding fail?');
  });

  it('records what was sent on the kept answer', async () => {
    mockedStream.mockImplementation(streamFor({}));
    const project = useProjectStore.getState().create('Billing');
    useProjectStore.getState().update(project.id, { instructions: 'Pence, as integers.' });
    useThreadStore.getState().setPendingProject('thr_g', project.id);

    await useChatStore
      .getState()
      .sendCompared('thr_g', 'Which one?', [MODELS[0].id, MODELS[1].id]);
    await useChatStore.getState().keepCandidate(MODELS[0].id);

    const reply = (useChatStore.getState().messages.thr_g ?? [])[1];
    expect(reply.context?.instructions).toBe('Pence, as integers.');
    expect(reply.context?.projectName).toBe('Billing');
  });

  it('sends the project instructions to both models', async () => {
    mockedStream.mockImplementation(streamFor({}));
    const project = useProjectStore.getState().create('Billing');
    useProjectStore.getState().update(project.id, { instructions: 'Be terse.' });
    useThreadStore.getState().setPendingProject('thr_h', project.id);

    await useChatStore
      .getState()
      .sendCompared('thr_h', 'Which one?', [MODELS[0].id, MODELS[1].id]);

    expect(mockedStream).toHaveBeenCalledTimes(2);
    for (const call of mockedStream.mock.calls) {
      expect(call[0].instructions).toBe('Be terse.');
    }
  });

  it('throws the whole thing away on discard', async () => {
    mockedStream.mockImplementation(streamFor({}));

    await useChatStore
      .getState()
      .sendCompared('thr_i', 'Which one?', [MODELS[0].id, MODELS[1].id]);
    useChatStore.getState().discardComparison();

    expect(useChatStore.getState().comparison).toBeNull();
    expect(useChatStore.getState().messages.thr_i).toBeUndefined();
  });

  it('refuses a second comparison while one is open', async () => {
    mockedStream.mockImplementation(streamFor({}));

    await useChatStore
      .getState()
      .sendCompared('thr_j', 'First', [MODELS[0].id, MODELS[1].id]);
    await useChatStore
      .getState()
      .sendCompared('thr_j', 'Second', [MODELS[0].id, MODELS[1].id]);

    expect(useChatStore.getState().comparison?.prompt).toBe('First');
    expect(mockedStream).toHaveBeenCalledTimes(2);
  });

  it('will not keep an answer that failed', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockedStream.mockImplementation((async function* (args: any) {
      if (args.model === MODELS[1].id) {
        yield { type: 'error' as const, message: 'timed out' };
        return;
      }
      yield { type: 'delta' as const, text: 'The API.' };
      yield { type: 'done' as const };
    }) as unknown as typeof streamReply);

    await useChatStore
      .getState()
      .sendCompared('thr_k', 'Which one?', [MODELS[0].id, MODELS[1].id]);
    await useChatStore.getState().keepCandidate(MODELS[1].id);

    expect(useChatStore.getState().messages.thr_k).toBeUndefined();
    expect(useChatStore.getState().comparison).not.toBeNull();
  });
});
