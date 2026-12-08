import { useChatStore } from '@/store/chatStore';
import { useProjectStore } from '@/store/projectStore';
import { useThreadStore } from '@/store/threadStore';

// The device database is unavailable under node, so every repository call is a
// no-op and the stores are exercised as pure in-memory state.
jest.mock('@/api/endpoints/chat', () => ({
  streamReply: jest.fn(),
}));

import { streamReply } from '@/api/endpoints/chat';

const mockedStream = streamReply as jest.MockedFunction<typeof streamReply>;

/** A stream that emits one chunk and ends, so `send` runs to completion. */
async function* oneChunk(): AsyncGenerator<{ type: 'delta'; text: string } | { type: 'done' }> {
  yield { type: 'delta', text: 'Fine.' };
  yield { type: 'done' };
}

beforeEach(() => {
  useProjectStore.setState({ projects: [], hydrated: true });
  useThreadStore.setState({ threads: [], hydrated: true, searchQuery: '' });
  useChatStore.setState({ messages: {}, hydratedThreads: {}, streaming: null, streamText: '', error: null });
  mockedStream.mockReset();
  mockedStream.mockImplementation(oneChunk);
});

describe('projects', () => {
  it('sends a project\u2019s instructions with the next message', async () => {
    const project = useProjectStore.getState().create('Billing rewrite');
    useProjectStore.getState().update(project.id, { instructions: 'Money is in pence.' });

    useThreadStore.getState().setPendingProject('thr_a', project.id);
    await useChatStore.getState().send('thr_a', 'Round this up?');

    expect(mockedStream).toHaveBeenCalledTimes(1);
    expect(mockedStream.mock.calls[0][0].instructions).toBe('Money is in pence.');
  });

  it('sends nothing extra for a chat outside a project', async () => {
    await useChatStore.getState().send('thr_b', 'Hello');
    expect(mockedStream.mock.calls[0][0].instructions).toBe('');
  });

  it('files a chat under the project it was started from', async () => {
    const project = useProjectStore.getState().create('Ledger');
    useThreadStore.getState().setPendingProject('thr_c', project.id);

    await useChatStore.getState().send('thr_c', 'First question');

    const thread = useThreadStore.getState().threads.find((t) => t.id === 'thr_c');
    expect(thread?.projectId).toBe(project.id);
  });

  it('keeps the chats when a project is deleted', async () => {
    const project = useProjectStore.getState().create('Doomed');
    useThreadStore.getState().setPendingProject('thr_d', project.id);
    await useChatStore.getState().send('thr_d', 'Still here?');

    useThreadStore.getState().clearProject(project.id);
    await useProjectStore.getState().remove(project.id);

    const thread = useThreadStore.getState().threads.find((t) => t.id === 'thr_d');
    expect(thread).toBeDefined();
    expect(thread?.projectId).toBeNull();
    expect(useProjectStore.getState().projects).toHaveLength(0);
  });

  it('records what was sent on the assistant message', async () => {
    const project = useProjectStore.getState().create('Terse');
    useProjectStore.getState().update(project.id, { instructions: 'Be terse. No preamble.' });
    useThreadStore.getState().setPendingProject('thr_e', project.id);

    await useChatStore.getState().send('thr_e', 'Why?');

    const messages = useChatStore.getState().messages.thr_e ?? [];
    const reply = messages.find((message) => message.role === 'assistant');
    expect(reply?.context).toMatchObject({
      messageCount: 1,
      omittedCount: 0,
      // Verbatim, not counted: the inspector shows it, so it has to be readable.
      instructions: 'Be terse. No preamble.',
      projectName: 'Terse',
      attachmentNames: [],
    });
    expect(reply?.model).toBeTruthy();
    expect(reply?.context?.elapsedMs).toBeGreaterThanOrEqual(0);
  });

  it('applies instructions edited after the chat was filed', async () => {
    // Instructions apply to the NEXT message, so an edit lands immediately.
    const project = useProjectStore.getState().create('Moving target');
    useThreadStore.getState().setPendingProject('thr_f', project.id);
    await useChatStore.getState().send('thr_f', 'One');

    useProjectStore.getState().update(project.id, { instructions: 'Now in Welsh.' });
    await useChatStore.getState().send('thr_f', 'Two');

    expect(mockedStream.mock.calls[0][0].instructions).toBe('');
    expect(mockedStream.mock.calls[1][0].instructions).toBe('Now in Welsh.');
  });
});

describe('what was sent', () => {
  it('records the whole chat going out when nothing was trimmed', async () => {
    await useChatStore.getState().send('thr_g', 'First');
    await useChatStore.getState().send('thr_g', 'Second');

    const messages = useChatStore.getState().messages.thr_g ?? [];
    const replies = messages.filter((message) => message.role === 'assistant');

    // The second request carried the first exchange plus the new question.
    expect(replies[0].context?.messageCount).toBe(1);
    expect(replies[1].context?.messageCount).toBe(3);
    expect(replies[1].context?.omittedCount).toBe(0);
  });

  it('records no instructions for a chat outside a project', async () => {
    await useChatStore.getState().send('thr_h', 'Hello');

    const reply = (useChatStore.getState().messages.thr_h ?? []).find(
      (message) => message.role === 'assistant'
    );
    expect(reply?.context?.instructions).toBeNull();
    expect(reply?.context?.projectName).toBeNull();
  });

  it('records the project name as it was at the time', async () => {
    const project = useProjectStore.getState().create('Original name');
    useProjectStore.getState().update(project.id, { instructions: 'Be brief.' });
    useThreadStore.getState().setPendingProject('thr_i', project.id);

    await useChatStore.getState().send('thr_i', 'Why?');

    // Renaming the project afterwards must not rewrite history.
    useProjectStore.getState().update(project.id, { name: 'Renamed', instructions: 'Be long.' });

    const reply = (useChatStore.getState().messages.thr_i ?? []).find(
      (message) => message.role === 'assistant'
    );
    expect(reply?.context?.projectName).toBe('Original name');
    expect(reply?.context?.instructions).toBe('Be brief.');
  });

  it('records the attachment names and no more', async () => {
    const file = {
      id: 'att_1',
      kind: 'file' as const,
      name: 'ledger.csv',
      mimeType: 'text/csv',
      size: 2048,
      width: null,
      height: null,
      path: 'att_1-ledger.csv',
      stored: true,
    };

    await useChatStore.getState().send('thr_j', 'Check this', [file]);

    const reply = (useChatStore.getState().messages.thr_j ?? []).find(
      (message) => message.role === 'assistant'
    );
    expect(reply?.context?.attachmentNames).toEqual(['ledger.csv']);
  });
});
