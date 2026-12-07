import { THREAD_TITLE_MAX } from '@/config/constants';

/** Derives a thread title from its first user message, the way the recents list wants it. */
export function titleFromFirstMessage(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (!flat) return 'New chat';
  if (flat.length <= THREAD_TITLE_MAX) return flat;
  const cut = flat.slice(0, THREAD_TITLE_MAX);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
