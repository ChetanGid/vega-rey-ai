/**
 * Runtime config. EXPO_PUBLIC_* vars are inlined at build time.
 * With no API URL set the app runs in mock mode (local echo), so it is
 * fully usable on a device before the backend exists.
 */
const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim() ?? '';

export const env = {
  apiUrl,
  /** True when there is no backend configured — chat replies are generated locally. */
  mockMode: apiUrl.length === 0,
  isDev: __DEV__,
} as const;
