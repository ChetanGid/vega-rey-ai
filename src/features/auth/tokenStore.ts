import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { logger } from '@/lib/logger';

const KEY = 'vegarey.auth.token';

/** SecureStore is unavailable on web; fall back to memory there so dev still works. */
let memoryToken: string | null = null;
const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

export async function getAuthToken(): Promise<string | null> {
  if (!isNative) return memoryToken;
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch (error) {
    logger.warn('could not read auth token', error);
    return null;
  }
}

export async function setAuthToken(token: string | null): Promise<void> {
  if (!isNative) {
    memoryToken = token;
    return;
  }
  try {
    if (token) await SecureStore.setItemAsync(KEY, token);
    else await SecureStore.deleteItemAsync(KEY);
  } catch (error) {
    logger.warn('could not write auth token', error);
  }
}
