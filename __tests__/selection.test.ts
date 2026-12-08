import { quotedRequest, splitSegments } from '@/features/chat/selection';

const texts = (input: string) => splitSegments(input).map((segment) => segment.text);

describe('splitSegments', () => {
  it('cuts a paragraph into sentences', () => {
    expect(
      texts('Ship it behind a flag. Reconciliation should run first. Tell support the day before.')
    ).toEqual([
      'Ship it behind a flag.',
      'Reconciliation should run first.',
      'Tell support the day before.',
    ]);
  });

  it('keeps an abbreviation in one piece', () => {
    // The failure nobody notices until it is on a screen in front of someone.
    expect(texts('Use a flag, e.g. a kill switch. Then backfill.')).toEqual([
      'Use a flag, e.g. a kill switch.',
      'Then backfill.',
    ]);
    expect(texts('Rounding, i.e. half-up, is the fix.')).toHaveLength(1);
    expect(texts('Pence, integers, etc. are fine.')).toHaveLength(1);
  });

  it('keeps an abbreviation followed by a capital or a number in one piece', () => {
    // These are the ones the lowercase-lookahead rule cannot catch, so they
    // are what the abbreviation list is actually for.
    expect(texts('Ask Dr. Smith about it.')).toEqual(['Ask Dr. Smith about it.']);
    expect(texts('See Fig. 4 for the rounding.')).toEqual(['See Fig. 4 for the rounding.']);
    expect(texts('Compare approx. 300 invoices.')).toHaveLength(1);
  });

  it('does not break on an initial or a version number', () => {
    expect(texts('Ask J. Random Hacker about it.')).toHaveLength(1);
    expect(texts('We are on 2. 4. 1 of the spec.')).toHaveLength(1);
  });

  it('breaks after a run of stops, not inside it', () => {
    expect(texts('Wait... that is wrong. Try again.')).toEqual([
      'Wait... that is wrong.',
      'Try again.',
    ]);
    expect(texts('Really?! Yes.')).toEqual(['Really?!', 'Yes.']);
  });

  it('does not break on a decimal point', () => {
    expect(texts('It is 3.5 pence per unit.')).toHaveLength(1);
  });

  it('keeps a fenced code block whole, however many stops it holds', () => {
    const segments = splitSegments(
      'Do this:\n\n```ts\nconst a = 1. // not a sentence\nfoo(); // nor this.\n```\n\nThen run it.'
    );

    const block = segments.find((segment) => segment.kind === 'block');
    expect(block?.text.startsWith('```ts')).toBe(true);
    expect(block?.text.endsWith('```')).toBe(true);
    expect(texts('x').length).toBe(1);
    expect(segments[segments.length - 1].text).toBe('Then run it.');
  });

  it('keeps an unclosed fence whole rather than losing the rest of the reply', () => {
    const segments = splitSegments('Here:\n\n```\nstill streaming');
    expect(segments[segments.length - 1].text).toBe('```\nstill streaming');
  });

  it('takes each list item, heading and table row as one piece', () => {
    expect(
      texts('## Three things\n\n- First. And more.\n- Second.\n\n1. Do this. Then that.')
    ).toEqual([
      '## Three things',
      '- First. And more.',
      '- Second.',
      '1. Do this. Then that.',
    ]);
  });

  it('points back at the exact characters in the original', () => {
    const body = 'One sentence. Another one.';
    for (const segment of splitSegments(body)) {
      expect(body.slice(segment.start, segment.end)).toBe(segment.text);
    }
  });

  it('drops blank lines instead of offering empty pieces', () => {
    expect(texts('One.\n\n\n\nTwo.')).toEqual(['One.', 'Two.']);
    expect(texts('   \n  ')).toEqual([]);
    expect(texts('')).toEqual([]);
  });

  it('handles a sentence with no final stop', () => {
    expect(texts('No full stop here')).toEqual(['No full stop here']);
  });
});

describe('quotedRequest', () => {
  it('sends the quote with the instruction, so the thread still reads later', () => {
    expect(quotedRequest('Reconciliation should run\nbefore the flag flips.', 'Explain this.')).toBe(
      '> Reconciliation should run before the flag flips.\n\nExplain this.'
    );
  });
});
