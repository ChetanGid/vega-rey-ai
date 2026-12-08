import { usePromptStore } from '@/store/promptStore';

beforeEach(() => {
  usePromptStore.setState({ prompts: [], seeded: true, hydrated: true });
});

describe('saved prompts', () => {
  it('keeps two prompts from answering to the same slash word', () => {
    const first = usePromptStore.getState().create({ name: 'standup' });
    const second = usePromptStore.getState().create({ name: 'standup' });

    expect(first.name).toBe('standup');
    expect(second.name).toBe('standup-2');
  });

  it('cleans up a name typed with spaces or punctuation', () => {
    expect(usePromptStore.getState().create({ name: 'My Standup!' }).name).toBe('my-standup');
  });

  it('renames on edit without colliding with an existing command', () => {
    usePromptStore.getState().create({ name: 'standup' });
    const other = usePromptStore.getState().create({ name: 'ticket' });

    usePromptStore.getState().update(other.id, { name: 'standup' });

    const renamed = usePromptStore.getState().prompts.find((p) => p.id === other.id);
    expect(renamed?.name).toBe('standup-2');
  });

  it('lets a prompt keep its own name when only the body changes', () => {
    const prompt = usePromptStore.getState().create({ name: 'standup' });
    usePromptStore.getState().update(prompt.id, { body: 'new body' });

    const after = usePromptStore.getState().prompts.find((p) => p.id === prompt.id);
    expect(after?.name).toBe('standup');
    expect(after?.body).toBe('new body');
  });

  it('lets a prompt be renamed to itself', () => {
    const prompt = usePromptStore.getState().create({ name: 'standup' });
    usePromptStore.getState().update(prompt.id, { name: 'standup' });

    const after = usePromptStore.getState().prompts.find((p) => p.id === prompt.id);
    expect(after?.name).toBe('standup');
  });

  it('falls back to a usable name when there is nothing left of it', () => {
    expect(usePromptStore.getState().create({ name: '!!!' }).name).toBe('prompt');
  });

  it('removes a prompt', () => {
    const prompt = usePromptStore.getState().create({ name: 'temp' });
    usePromptStore.getState().remove(prompt.id);
    expect(usePromptStore.getState().prompts).toEqual([]);
  });
});
