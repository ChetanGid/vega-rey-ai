import { env } from '@/config/env';

export const logger = {
  debug: (...args: unknown[]) => {
    if (env.isDev) console.log('[vega]', ...args);
  },
  warn: (...args: unknown[]) => console.warn('[vega]', ...args),
  error: (...args: unknown[]) => console.error('[vega]', ...args),
};
