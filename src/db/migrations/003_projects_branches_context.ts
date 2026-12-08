/**
 * One migration for the schema every new feature needs, because `user_version`
 * is append-only and a half-dozen tiny migrations would be harder to read than
 * one that states its whole intent.
 *
 * - `projects`: a named set of chats sharing one block of instructions.
 * - `threads.project_id`: nullable, ON DELETE SET NULL. Deleting a project
 *   must not delete the conversations inside it — people group chats to find
 *   them, not to make them disposable.
 * - `threads.branched_from_id`: which thread this one was split off, so the
 *   drawer can nest it. Also SET NULL: deleting a parent orphans the branch
 *   rather than taking it along.
 * - `messages.model` and `messages.context`: what actually produced a reply.
 *   Without these, any model label on an old message is a guess, because the
 *   selected model can change afterwards.
 *
 * SQLite's ALTER TABLE ADD COLUMN cannot add a column with a non-constant
 * default, which is why these are all plain nullable columns.
 */
export const migration003ProjectsBranchesContext = `
CREATE TABLE IF NOT EXISTS projects (
  id            TEXT PRIMARY KEY NOT NULL,
  name          TEXT NOT NULL,
  instructions  TEXT NOT NULL DEFAULT '',
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

ALTER TABLE threads ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE threads ADD COLUMN branched_from_id TEXT REFERENCES threads(id) ON DELETE SET NULL;

ALTER TABLE messages ADD COLUMN model TEXT;
ALTER TABLE messages ADD COLUMN context TEXT;

CREATE INDEX IF NOT EXISTS idx_threads_project ON threads(project_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_threads_branch ON threads(branched_from_id);
CREATE INDEX IF NOT EXISTS idx_projects_updated ON projects(updated_at DESC);
`;
