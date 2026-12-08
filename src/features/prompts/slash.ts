/**
 * Parsing for slash commands and the blanks a saved prompt leaves behind.
 * Pure, so the behaviour can be pinned down without a composer on screen.
 */

export type SlashQuery = {
  /** True while the composer holds nothing but a slash word. */
  active: boolean;
  /** The characters after the slash, lowercased. '' right after typing '/'. */
  query: string;
};

/**
 * A slash command only counts at the very start of an otherwise empty
 * composer. Once there is a space the user is writing a sentence, not picking a
 * prompt — "/dev/null is fine" must not keep a menu open over the keyboard.
 */
export function parseSlash(text: string): SlashQuery {
  const match = /^\/([A-Za-z0-9_-]*)$/.exec(text);
  if (!match) return { active: false, query: '' };
  return { active: true, query: match[1].toLowerCase() };
}

/** Blanks are written [like this] in a prompt body. */
export type Blank = { start: number; end: number; label: string };

export function findBlanks(body: string): Blank[] {
  // Built per call on purpose: a module-level /g/ regex carries lastIndex
  // between calls, and this runs from a useMemo on every keystroke.
  const BLANK = /\[([^[\]\n]+)\]/g;
  const found: Blank[] = [];
  let match: RegExpExecArray | null;
  while ((match = BLANK.exec(body)) !== null) {
    found.push({ start: match.index, end: match.index + match[0].length, label: match[1] });
  }
  return found;
}

/**
 * The blank to fill next: the first one starting at or after the cursor,
 * wrapping to the first blank if the cursor is past the last. Null when there
 * are none left.
 */
export function nextBlank(body: string, cursor: number): Blank | null {
  const blanks = findBlanks(body);
  if (blanks.length === 0) return null;
  return blanks.find((blank) => blank.start >= cursor) ?? blanks[0];
}

/** Ranks saved prompts against what has been typed after the slash. */
export function matchPrompts<T extends { name: string; description: string }>(
  prompts: T[],
  query: string
): T[] {
  if (!query) return prompts;
  const needle = query.toLowerCase();

  const scored = prompts
    .map((prompt) => {
      const name = prompt.name.toLowerCase();
      // A prefix match is what someone typing a command means; a match
      // anywhere is a fallback, and the description is the last resort.
      if (name.startsWith(needle)) return { prompt, score: 0 };
      if (name.includes(needle)) return { prompt, score: 1 };
      if (prompt.description.toLowerCase().includes(needle)) return { prompt, score: 2 };
      return null;
    })
    .filter((entry): entry is { prompt: T; score: number } => entry !== null);

  return scored.sort((a, b) => a.score - b.score).map((entry) => entry.prompt);
}

/** Strips a name down to what can follow a slash. */
export function normaliseName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^\/+/, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}
