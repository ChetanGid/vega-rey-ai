import type { Thread } from '@/features/chat/types';
import { getDb, persistenceAvailable } from '../sqlite';

type Row = {
  id: string;
  title: string;
  preview: string;
  created_at: number;
  updated_at: number;
  pinned: number;
};

const toThread = (row: Row): Thread => ({
  id: row.id,
  title: row.title,
  preview: row.preview,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  pinned: row.pinned === 1,
});

export const threadRepo = {
  async list(): Promise<Thread[]> {
    if (!persistenceAvailable) return [];
    const db = await getDb();
    const rows = await db.getAllAsync<Row>(
      'SELECT * FROM threads ORDER BY pinned DESC, updated_at DESC'
    );
    return rows.map(toThread);
  },

  async upsert(thread: Thread): Promise<void> {
    if (!persistenceAvailable) return;
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO threads (id, title, preview, created_at, updated_at, pinned)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         preview = excluded.preview,
         updated_at = excluded.updated_at,
         pinned = excluded.pinned`,
      [
        thread.id,
        thread.title,
        thread.preview,
        thread.createdAt,
        thread.updatedAt,
        thread.pinned ? 1 : 0,
      ]
    );
  },

  async remove(id: string): Promise<void> {
    if (!persistenceAvailable) return;
    const db = await getDb();
    await db.runAsync('DELETE FROM messages WHERE thread_id = ?', [id]);
    await db.runAsync('DELETE FROM threads WHERE id = ?', [id]);
  },
};
