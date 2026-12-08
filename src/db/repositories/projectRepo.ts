import type { Project } from '@/features/chat/types';
import { getDb, persistenceAvailable } from '../sqlite';

type Row = {
  id: string;
  name: string;
  instructions: string;
  created_at: number;
  updated_at: number;
};

const toProject = (row: Row): Project => ({
  id: row.id,
  name: row.name,
  instructions: row.instructions,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const projectRepo = {
  async list(): Promise<Project[]> {
    if (!persistenceAvailable) return [];
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM projects ORDER BY updated_at DESC');
    return rows.map(toProject);
  },

  async upsert(project: Project): Promise<void> {
    if (!persistenceAvailable) return;
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO projects (id, name, instructions, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         instructions = excluded.instructions,
         updated_at = excluded.updated_at`,
      [project.id, project.name, project.instructions, project.createdAt, project.updatedAt]
    );
  },

  /**
   * Deleting a project keeps its chats. They are the user's work; the project
   * was only a folder around them. `project_id` is declared ON DELETE SET NULL,
   * so the chats reappear in Recents unfiled rather than vanishing.
   */
  async remove(id: string): Promise<void> {
    if (!persistenceAvailable) return;
    const db = await getDb();
    await db.runAsync('DELETE FROM projects WHERE id = ?', [id]);
  },
};
