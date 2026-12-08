import { quoteForComposer, readSharedText, SHARED_TEXT_MAX } from '@/features/share/sharedText';
import { useDraftStore } from '@/store/draftStore';

describe('readSharedText', () => {
  it('takes text as it comes', () => {
    expect(readSharedText('Banker’s rounding avoids the upward bias.')).toEqual({
      text: 'Banker’s rounding avoids the upward bias.',
      truncated: false,
    });
  });

  it('takes the first value when the parameter arrived twice', () => {
    expect(readSharedText(['first', 'second'])?.text).toBe('first');
  });

  it('treats nothing, and nothing but whitespace, as nothing', () => {
    expect(readSharedText(undefined)).toBeNull();
    expect(readSharedText('')).toBeNull();
    expect(readSharedText('   \n\n  \t ')).toBeNull();
    expect(readSharedText([])).toBeNull();
  });

  it('keeps paragraph breaks but collapses the rest', () => {
    expect(readSharedText('One.\n\n\n\n\nTwo.')?.text).toBe('One.\n\nTwo.');
  });

  it('normalises Windows line endings', () => {
    expect(readSharedText('One.\r\nTwo.')?.text).toBe('One.\nTwo.');
  });

  it('strips trailing spaces a source app left on each line', () => {
    expect(readSharedText('One.   \nTwo.  ')?.text).toBe('One.\nTwo.');
  });

  it('cuts a document down and says it did', () => {
    const long = `${'word '.repeat(2000)}end`;
    const result = readSharedText(long);

    expect(result?.truncated).toBe(true);
    expect((result?.text.length ?? 0)).toBeLessThanOrEqual(SHARED_TEXT_MAX + 1);
    expect(result?.text.endsWith('…')).toBe(true);
  });

  it('cuts at a word boundary when there is one nearby', () => {
    const long = `${'word '.repeat(2000)}end`;
    expect(readSharedText(long)?.text).not.toMatch(/wor…$/);
  });

  it('still cuts text with no spaces at all', () => {
    const result = readSharedText('x'.repeat(SHARED_TEXT_MAX + 500));
    expect(result?.truncated).toBe(true);
    expect(result?.text.length).toBe(SHARED_TEXT_MAX + 1);
  });
});

describe('quoteForComposer', () => {
  it('quotes every line and leaves the cursor below', () => {
    expect(quoteForComposer('One.\n\nTwo.')).toBe('> One.\n>\n> Two.\n\n');
  });
});

describe('drafts', () => {
  beforeEach(() => useDraftStore.setState({ drafts: {} }));

  it('hands a draft over once and then forgets it', () => {
    useDraftStore.getState().setDraft('thr_1', '> quoted\n\n');

    expect(useDraftStore.getState().takeDraft('thr_1')).toBe('> quoted\n\n');
    // Taken twice, the second composer to mount would get the quote again.
    expect(useDraftStore.getState().takeDraft('thr_1')).toBeNull();
  });

  it('gives nothing for a thread with no draft', () => {
    expect(useDraftStore.getState().takeDraft('thr_none')).toBeNull();
  });

  it('keeps other threads\u2019 drafts when one is taken', () => {
    useDraftStore.getState().setDraft('a', 'A');
    useDraftStore.getState().setDraft('b', 'B');

    useDraftStore.getState().takeDraft('a');
    expect(useDraftStore.getState().drafts).toEqual({ b: 'B' });
  });
});
