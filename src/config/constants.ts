export const APP_NAME = 'Vega Rey';
export const APP_TAGLINE = 'Ask anything.';

export const STARTER_PROMPTS = [
  'Explain a hard idea simply',
  'Draft a reply to this message',
  'Plan my week around 3 priorities',
] as const;

/** Characters the mock stream emits per tick, and the tick interval. */
export const MOCK_STREAM = { chunkSize: 3, intervalMs: 18 } as const;

export const THREAD_TITLE_MAX = 48;
export const DEFAULT_MODEL = 'vega-rey-1';

/**
 * Composer attachment limits. Deliberately small: these ride along with every
 * request in the thread, over a phone connection.
 */
export const ATTACHMENTS = {
  maxCount: 6,
  /**
   * Decimal, not 20 MiB: formatBytes shows decimal units to match the OS
   * pickers, and 20 MiB would render as "21 MB" — an error message quoting a
   * limit one number off from the limit it enforces.
   */
  maxBytes: 20 * 1000 * 1000,
} as const;
