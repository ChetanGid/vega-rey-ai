import { findBlanks, matchPrompts, nextBlank, normaliseName, parseSlash } from '@/features/prompts/slash';

describe('parseSlash', () => {
  it('opens on a bare slash', () => {
    expect(parseSlash('/')).toEqual({ active: true, query: '' });
  });

  it('carries what has been typed after it', () => {
    expect(parseSlash('/st')).toEqual({ active: true, query: 'st' });
    expect(parseSlash('/StandUp')).toEqual({ active: true, query: 'standup' });
  });

  it('closes once there is a space, so a sentence is a sentence', () => {
    // The case that would otherwise park a menu over the keyboard mid-thought.
    expect(parseSlash('/dev/null is fine').active).toBe(false);
    expect(parseSlash('/standup ').active).toBe(false);
  });

  it('ignores a slash that is not at the start', () => {
    expect(parseSlash('what about /standup').active).toBe(false);
    expect(parseSlash(' /standup').active).toBe(false);
  });

  it('ignores a second slash', () => {
    expect(parseSlash('/dev/null').active).toBe(false);
  });

  it('is inactive on empty text', () => {
    expect(parseSlash('').active).toBe(false);
  });
});

describe('findBlanks', () => {
  it('finds each [blank] and where it is', () => {
    const body = 'Review this diff for [what to look for].\n\n[paste the diff]';
    expect(findBlanks(body).map((blank) => blank.label)).toEqual([
      'what to look for',
      'paste the diff',
    ]);
    expect(body.slice(findBlanks(body)[0].start, findBlanks(body)[0].end)).toBe(
      '[what to look for]'
    );
  });

  it('returns the same answer twice in a row', () => {
    // Called from a useMemo on every keystroke, so repeated calls have to be
    // independent of one another.
    const body = 'a [one] b [two]';
    expect(findBlanks(body)).toEqual(findBlanks(body));
    expect(findBlanks(body)).toHaveLength(2);
  });

  it('ignores brackets with nothing in them, and ones spanning a line', () => {
    expect(findBlanks('[] [\n] ok')).toEqual([]);
  });

  it('finds nothing in a prompt with no blanks', () => {
    expect(findBlanks('Just ask the question.')).toEqual([]);
  });
});

describe('nextBlank', () => {
  const body = 'a [one] b [two] c';

  it('picks the first blank at or after the cursor', () => {
    expect(nextBlank(body, 0)?.label).toBe('one');
    expect(nextBlank(body, 3)?.label).toBe('two');
  });

  it('wraps round rather than giving up at the end', () => {
    expect(nextBlank(body, body.length)?.label).toBe('one');
  });

  it('is null when there is nothing to fill', () => {
    expect(nextBlank('nothing here', 0)).toBeNull();
  });
});

describe('matchPrompts', () => {
  const prompts = [
    { name: 'standards', description: 'Check a diff against our style rules' },
    { name: 'standup', description: 'Three lines from notes' },
    { name: 'story', description: 'Turn a bug into a ticket' },
    { name: 'brief', description: 'Standup-adjacent summary' },
  ];

  it('returns everything for an empty query', () => {
    expect(matchPrompts(prompts, '')).toHaveLength(4);
  });

  it('puts prefix matches before matches in a description', () => {
    const names = matchPrompts(prompts, 'stand').map((prompt) => prompt.name);
    expect(names.slice(0, 2).sort()).toEqual(['standards', 'standup']);
    expect(names[2]).toBe('brief');
  });

  it('drops what does not match at all', () => {
    expect(matchPrompts(prompts, 'zzz')).toEqual([]);
  });
});

describe('normaliseName', () => {
  it('makes a name usable after a slash', () => {
    expect(normaliseName('My Standup!')).toBe('my-standup');
    expect(normaliseName('/already-slashed')).toBe('already-slashed');
    expect(normaliseName('  spaced  out  ')).toBe('spaced-out');
  });

  it('does not produce a name that is only punctuation', () => {
    expect(normaliseName('!!!')).toBe('');
  });
});
