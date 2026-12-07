/**
 * A runtime without the ExpoSQLite native module must cost us saved history,
 * not the whole app.
 *
 * Importing expo-sqlite runs `requireNativeModule('ExpoSQLite')` at module
 * scope. Because src/db/sqlite.ts is reached from app/_layout.tsx, a top-level
 * import of it means that throw happens while the root layout is still being
 * evaluated, and every screen dies with it — the real failure this guards.
 */
import { Platform } from 'react-native';

jest.mock('expo-sqlite', () => {
  throw new Error("Cannot find native module 'ExpoSQLite'");
});

describe('sqlite on a runtime without the native module', () => {
  it('is exercising the native path, not the web short-circuit', () => {
    // Without this the suite would pass vacuously on a web-flavoured runner,
    // which skips the require entirely.
    expect(Platform.OS).not.toBe('web');
  });

  it('reports persistence as unavailable instead of throwing on import', () => {
    const { persistenceAvailable } = require('@/db/sqlite');
    expect(persistenceAvailable).toBe(false);
  });

  it('still starts up, so the chat screen renders', async () => {
    const { initStorage } = require('@/db/sqlite');
    await expect(initStorage()).resolves.toBeUndefined();
  });

  it('refuses database work rather than handing back a broken handle', async () => {
    const { getDb } = require('@/db/sqlite');
    await expect(getDb()).rejects.toThrow('SQLite is not available');
  });

  it('lets the repositories return empty results', async () => {
    const { threadRepo } = require('@/db/repositories/threadRepo');
    await expect(threadRepo.list()).resolves.toEqual([]);
  });
});
