/**
 * What arrives from another app, cleaned up enough to put in a composer.
 *
 * Shared text is other people's data: it can be enormous, it can be a single
 * newline, and it can carry whatever whitespace the source app felt like.
 */

/**
 * Longer than this and it is a document, not a quote. The cap is here rather
 * than in the UI so the composer can never be handed something that takes a
 * second to lay out.
 */
export const SHARED_TEXT_MAX = 4000;

export type SharedText = {
  text: string;
  /** True when the original was longer than the cap and has been cut. */
  truncated: boolean;
};

export function readSharedText(raw: string | string[] | undefined): SharedText | null {
  // expo-router hands back an array when a query key appears more than once.
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first !== 'string') return null;

  // Collapse runs of blank lines, but keep paragraph breaks: a quote that
  // loses its shape is harder to read than one with extra space.
  const tidied = first
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+$/gm, '')
    .trim();

  if (tidied.length === 0) return null;

  if (tidied.length <= SHARED_TEXT_MAX) return { text: tidied, truncated: false };

  const cut = tidied.slice(0, SHARED_TEXT_MAX);
  const lastSpace = cut.lastIndexOf(' ');
  return {
    text: `${(lastSpace > SHARED_TEXT_MAX - 200 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`,
    truncated: true,
  };
}

/** The composer text for a quote shared in from elsewhere. */
export function quoteForComposer(text: string): string {
  const quoted = text
    .split('\n')
    .map((line) => (line ? `> ${line}` : '>'))
    .join('\n');
  return `${quoted}\n\n`;
}
