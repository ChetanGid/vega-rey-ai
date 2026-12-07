/**
 * Attachments live in their own table rather than a JSON column on messages, so
 * a future screen can ask questions across them ("every image in this chat")
 * without parsing every row.
 *
 * Only metadata is here. The bytes sit in the app's attachments directory, and
 * `path` is the file name inside it — see lib/attachmentFiles.ts for why the
 * absolute URI is rebuilt on read instead of being stored.
 */
export const migration002Attachments = `
CREATE TABLE IF NOT EXISTS attachments (
  id          TEXT PRIMARY KEY NOT NULL,
  message_id  TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  name        TEXT NOT NULL,
  mime_type   TEXT,
  size        INTEGER,
  width       INTEGER,
  height      INTEGER,
  path        TEXT NOT NULL,
  stored      INTEGER NOT NULL DEFAULT 1,
  position    INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_attachments_message ON attachments(message_id, position);
`;
