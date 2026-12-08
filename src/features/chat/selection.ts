/**
 * Splitting a reply into pieces small enough to act on.
 *
 * React Native gives no way to read what a user has highlighted in a Text —
 * the platform shows its own Copy/Share menu and tells the app nothing. So
 * selection here means tapping a piece, and this decides what the pieces are.
 *
 * Pure, and tested: a splitter that cuts "e.g." in half is the kind of thing
 * nobody notices until it is in front of someone.
 */

export type Segment = {
  /** Offset in the original text, so the quote can be lifted back out verbatim. */
  start: number;
  end: number;
  text: string;
  /** Code and tables are taken whole; there is no sentence inside them. */
  kind: 'sentence' | 'block';
};

/**
 * Words that end in a full stop without ending a sentence. Lowercased for
 * comparison; a trailing stop is not included.
 */
const ABBREVIATIONS = new Set([
  'e.g',
  'i.e',
  'etc',
  'vs',
  'cf',
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'st',
  'no',
  'fig',
  'approx',
  'al',
]);

/** The word immediately before a candidate break, without its final stop. */
function wordBefore(text: string, stopIndex: number): string {
  let start = stopIndex;
  while (start > 0 && !/\s/.test(text[start - 1])) start -= 1;
  return text.slice(start, stopIndex).toLowerCase();
}

function endsSentence(text: string, index: number): boolean {
  const char = text[index];
  if (char !== '.' && char !== '!' && char !== '?') return false;

  // A run of stops ("...", "?!") breaks only after the last of them.
  if (/[.!?]/.test(text[index + 1] ?? '')) return false;

  // Something has to follow, and it has to be whitespace.
  const after = text[index + 1];
  if (after === undefined) return true;
  if (!/\s/.test(after)) return false;

  // A lowercase word after the stop means the sentence carried on through it:
  // "Wait... that is wrong." is one thought, not two. This catches the
  // abbreviations the list below has never heard of.
  let next = index + 1;
  while (next < text.length && /\s/.test(text[next])) next += 1;
  if (next < text.length && /^[a-z]$/.test(text[next])) return false;

  if (char === '.') {
    const word = wordBefore(text, index);
    if (ABBREVIATIONS.has(word)) return false;
    // A single letter before the stop is an initial: "J. Random Hacker".
    if (/^[a-z]$/.test(word)) return false;
    // A number before it is a list marker or a version: "1. Do this".
    if (/^\d+$/.test(word)) return false;
  }

  return true;
}

/** True for a line that is its own unit: a list item, a heading, a table row. */
function isOwnLine(line: string): boolean {
  const trimmed = line.trimStart();
  return (
    /^[-*+]\s/.test(trimmed) ||
    /^\d+[.)]\s/.test(trimmed) ||
    /^#{1,6}\s/.test(trimmed) ||
    /^>\s?/.test(trimmed) ||
    trimmed.startsWith('|')
  );
}

const FENCE = /^\s*(```|~~~)/;

/**
 * Cuts a reply into tappable pieces: one per sentence, one per list item or
 * heading, and one per fenced code block however long it is.
 */
export function splitSegments(text: string): Segment[] {
  const segments: Segment[] = [];
  const lines = text.split('\n');

  let offset = 0;
  let index = 0;

  const push = (start: number, end: number, kind: Segment['kind']) => {
    const slice = text.slice(start, end);
    if (slice.trim().length === 0) return;
    // Trim to the content, so a tap highlights words rather than blank space.
    const leading = slice.length - slice.trimStart().length;
    const trailing = slice.length - slice.trimEnd().length;
    segments.push({
      start: start + leading,
      end: end - trailing,
      text: slice.trim(),
      kind,
    });
  };

  while (index < lines.length) {
    const line = lines[index];
    const lineStart = offset;
    const lineEnd = offset + line.length;

    if (FENCE.test(line)) {
      // Swallow to the closing fence, or to the end if it never closes.
      let end = lineEnd;
      let cursor = index + 1;
      let cursorOffset = lineEnd + 1;
      while (cursor < lines.length) {
        end = cursorOffset + lines[cursor].length;
        const closed = FENCE.test(lines[cursor]);
        cursorOffset = end + 1;
        cursor += 1;
        if (closed) break;
      }
      push(lineStart, end, 'block');
      offset = cursorOffset;
      index = cursor;
      continue;
    }

    if (isOwnLine(line)) {
      push(lineStart, lineEnd, 'block');
      offset = lineEnd + 1;
      index += 1;
      continue;
    }

    // An ordinary line: cut it into sentences.
    let sentenceStart = lineStart;
    for (let i = 0; i < line.length; i += 1) {
      if (endsSentence(line, i)) {
        push(sentenceStart, lineStart + i + 1, 'sentence');
        sentenceStart = lineStart + i + 1;
      }
    }
    push(sentenceStart, lineEnd, 'sentence');

    offset = lineEnd + 1;
    index += 1;
  }

  return segments;
}

/** What goes in the composer when an action is taken on a quote. */
export function quotedRequest(quote: string, instruction: string): string {
  const flat = quote.replace(/\s+/g, ' ').trim();
  return `> ${flat}\n\n${instruction}`;
}
