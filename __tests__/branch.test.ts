import { unsharedAttachments } from '@/lib/attachmentFiles';
import { toRows } from '@/features/threads/utils/groupThreadsByDate';
import { useChatStore } from '@/store/chatStore';
import { useProjectStore } from '@/store/projectStore';
import { useThreadStore } from '@/store/threadStore';
import { makeMessage, makeThread } from '@/test/factories';

beforeEach(() => {
  useProjectStore.setState({ projects: [], hydrated: true });
  useThreadStore.setState({ threads: [], hydrated: true, searchQuery: '' });
  useChatStore.setState({
    messages: {},
    hydratedThreads: {},
    streaming: null,
    streamText: '',
    error: null,
  });
});

/** A four-turn thread: two questions, two answers. */
const seed = (threadId = 'thr_parent') => {
  const messages = [
    makeMessage({ id: 'm1', threadId, role: 'user', text: 'Why does the rounding fail?' }),
    makeMessage({ id: 'm2', threadId, role: 'assistant', text: 'It floors instead of rounding.' }),
    makeMessage({ id: 'm3', threadId, role: 'user', text: 'And the fix?' }),
    makeMessage({ id: 'm4', threadId, role: 'assistant', text: 'Round half-up at the boundary.' }),
  ];
  useChatStore.setState({ messages: { [threadId]: messages }, hydratedThreads: { [threadId]: true } });
  useThreadStore.setState({
    threads: [makeThread({ id: threadId, title: 'Billing bug' })],
    hydrated: true,
    searchQuery: '',
  });
  return messages;
};

describe('branching a conversation', () => {
  it('copies everything up to and including the branch point', () => {
    seed();
    const branchId = useChatStore.getState().branchFrom('thr_parent', 'm2');

    expect(branchId).not.toBeNull();
    const copied = useChatStore.getState().messages[branchId as string];
    expect(copied.map((m) => m.text)).toEqual([
      'Why does the rounding fail?',
      'It floors instead of rounding.',
    ]);
  });

  it('leaves the original thread exactly as it was', () => {
    seed();
    // A snapshot of values, not the array the store holds: comparing that
    // array against itself passes even when branching has spliced it.
    const before = JSON.parse(
      JSON.stringify(useChatStore.getState().messages.thr_parent)
    ) as unknown;

    useChatStore.getState().branchFrom('thr_parent', 'm2');

    expect(useChatStore.getState().messages.thr_parent).toEqual(before);
  });

  it('gives the copies new ids so the two threads never share a row', () => {
    seed();
    const branchId = useChatStore.getState().branchFrom('thr_parent', 'm4') as string;

    const originalIds = new Set(useChatStore.getState().messages.thr_parent.map((m) => m.id));
    for (const message of useChatStore.getState().messages[branchId]) {
      expect(originalIds.has(message.id)).toBe(false);
      expect(message.threadId).toBe(branchId);
    }
  });

  it('records which chat it came from', () => {
    seed();
    const branchId = useChatStore.getState().branchFrom('thr_parent', 'm2') as string;

    const branch = useThreadStore.getState().threads.find((t) => t.id === branchId);
    expect(branch?.branchedFromId).toBe('thr_parent');
  });

  it('names the branch after its parent and the question it forked at', () => {
    seed();
    const branchId = useChatStore.getState().branchFrom('thr_parent', 'm2') as string;

    const branch = useThreadStore.getState().threads.find((t) => t.id === branchId);
    expect(branch?.title).toBe('Billing bug — Why does the rounding fail?');
  });

  it('inherits the parent\u2019s project', () => {
    seed();
    const project = useProjectStore.getState().create('Billing rewrite');
    useThreadStore.getState().setProject('thr_parent', project.id);

    const branchId = useChatStore.getState().branchFrom('thr_parent', 'm2') as string;
    const branch = useThreadStore.getState().threads.find((t) => t.id === branchId);
    expect(branch?.projectId).toBe(project.id);
  });

  it('returns null for a message that is not in the thread', () => {
    seed();
    expect(useChatStore.getState().branchFrom('thr_parent', 'nope')).toBeNull();
    expect(useThreadStore.getState().threads).toHaveLength(1);
  });

  it('can branch a branch', () => {
    seed();
    const first = useChatStore.getState().branchFrom('thr_parent', 'm4') as string;
    const firstMessages = useChatStore.getState().messages[first];
    const second = useChatStore.getState().branchFrom(first, firstMessages[1].id) as string;

    expect(useChatStore.getState().messages[second]).toHaveLength(2);
    const branch = useThreadStore.getState().threads.find((t) => t.id === second);
    expect(branch?.branchedFromId).toBe(first);
  });
});

describe('the drawer list', () => {
  const section = (threads: ReturnType<typeof makeThread>[]) => [{ title: 'Today', data: threads }];

  it('puts a branch directly under its parent, indented', () => {
    const rows = toRows(
      section([
        makeThread({ id: 'a', title: 'A' }),
        makeThread({ id: 'b', title: 'B' }),
        makeThread({ id: 'a1', title: 'A branch', branchedFromId: 'a' }),
      ])
    );

    expect(rows.filter((r) => r.kind === 'thread').map((r) => [r.id, r.depth])).toEqual([
      ['a', 0],
      ['a1', 1],
      ['b', 0],
    ]);
  });

  it('leaves a branch at the top level when its parent is in another section', () => {
    const rows = toRows(section([makeThread({ id: 'orphan', branchedFromId: 'gone' })]));
    const threads = rows.filter((r) => r.kind === 'thread');

    expect(threads).toHaveLength(1);
    expect(threads[0].depth).toBe(0);
  });

  it('stops indenting past the cap', () => {
    const rows = toRows(
      section([
        makeThread({ id: 'a' }),
        makeThread({ id: 'b', branchedFromId: 'a' }),
        makeThread({ id: 'c', branchedFromId: 'b' }),
        makeThread({ id: 'd', branchedFromId: 'c' }),
      ])
    );

    expect(rows.filter((r) => r.kind === 'thread').map((r) => r.depth)).toEqual([0, 1, 2, 2]);
  });

  it('lists every chat even if the branch links form a cycle', () => {
    // No code path makes one; a hand-edited database could, and the drawer
    // must not hang or silently drop a chat.
    const rows = toRows(
      section([
        makeThread({ id: 'x', branchedFromId: 'y' }),
        makeThread({ id: 'y', branchedFromId: 'x' }),
      ])
    );

    expect(rows.filter((r) => r.kind === 'thread').map((r) => r.id).sort()).toEqual(['x', 'y']);
  });
});

describe('deleting a thread that shares files with a branch', () => {
  const file = (id: string, path: string) => ({
    id,
    kind: 'image' as const,
    name: 'photo.jpg',
    mimeType: 'image/jpeg',
    size: 1,
    width: null,
    height: null,
    path,
    stored: true,
  });

  it('keeps a file the other thread still points at', () => {
    const own = [file('att_1', 'att_1-photo.jpg'), file('att_2', 'att_2-other.jpg')];
    const elsewhere = new Set(['att_1-photo.jpg']);

    expect(unsharedAttachments(own, elsewhere).map((a) => a.id)).toEqual(['att_2']);
  });

  it('deletes everything when nothing else refers to the files', () => {
    const own = [file('att_1', 'a.jpg'), file('att_2', 'b.jpg')];
    expect(unsharedAttachments(own, new Set())).toHaveLength(2);
  });
});
