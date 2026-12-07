import { titleFromFirstMessage } from '@/lib/titleFromFirstMessage';

describe('titleFromFirstMessage', () => {
  it('falls back for empty input', () => {
    expect(titleFromFirstMessage('   ')).toBe('New chat');
  });

  it('collapses whitespace', () => {
    expect(titleFromFirstMessage('hello\n\n  world')).toBe('hello world');
  });

  it('truncates long prompts on a word boundary', () => {
    const title = titleFromFirstMessage(
      'Explain the difference between optimistic and pessimistic locking in databases'
    );
    expect(title.length).toBeLessThanOrEqual(49);
    expect(title.endsWith('…')).toBe(true);
    expect(title).not.toMatch(/\s…$/);
  });
});
