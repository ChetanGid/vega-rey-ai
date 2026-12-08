import { Platform } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';

import { logger } from '@/lib/logger';
import { migration001Init } from './migrations/001_init';
import { migration002Attachments } from './migrations/002_attachments';
import { migration003ProjectsBranchesContext } from './migrations/003_projects_branches_context';

const DB_NAME = 'vegarey.db';
const MIGRATIONS = [
  migration001Init,
  migration002Attachments,
  migration003ProjectsBranchesContext,
];

type SqliteModule = typeof import('expo-sqlite');

/**
 * Loads expo-sqlite, or returns null if this runtime cannot provide it.
 *
 * Deliberately a guarded `require` rather than a top-level `import`. Importing
 * expo-sqlite executes `requireNativeModule('ExpoSQLite')` at module scope, so
 * on a runtime without that native module the throw happens while the root
 * layout is still being evaluated — which takes down the entire app, chat
 * included, rather than just the part that saves history.
 *
 * Skipped outright on web: expo-sqlite's web backend runs SQLite as WASM in a
 * worker that needs SharedArrayBuffer, which browsers expose only to
 * cross-origin-isolated pages, and the Expo dev server does not set those
 * headers.
 *
 * Either way every repository short-circuits on `persistenceAvailable`, so the
 * app runs fully in memory: the stores keep working and nothing persists
 * between launches.
 */
function loadSqlite(): SqliteModule | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-sqlite') as SqliteModule;
  } catch (error) {
    logger.error('expo-sqlite unavailable — running without saved history', error);
    return null;
  }
}

const sqlite = loadSqlite();

export const persistenceAvailable = sqlite !== null;

let dbPromise: Promise<SQLiteDatabase> | null = null;

/**
 * Opens the database once per app session and brings the schema up to date.
 * user_version tracks which migrations have run, so adding one is append-only.
 */
export function getDb(): Promise<SQLiteDatabase> {
  // Captured so the null check narrows inside the async closure below.
  const module = sqlite;
  if (!module) {
    return Promise.reject(new Error('SQLite is not available on this platform'));
  }

  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await module.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

      const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      const current = row?.user_version ?? 0;

      for (let version = current; version < MIGRATIONS.length; version += 1) {
        logger.debug(`running migration ${version + 1}`);
        await db.execAsync(MIGRATIONS[version]);
        await db.execAsync(`PRAGMA user_version = ${version + 1}`);
      }

      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

/** Called once at startup. Resolves on every platform, persistent or not. */
export async function initStorage(): Promise<void> {
  if (!persistenceAvailable) {
    logger.debug('running without persistence');
    return;
  }
  await getDb();
}

export async function resetDb(): Promise<void> {
  if (!persistenceAvailable) return;
  const db = await getDb();
  // attachments cascade from messages; foreign_keys is ON.
  await db.execAsync('DELETE FROM messages; DELETE FROM threads; DELETE FROM projects;');
}
