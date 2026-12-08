import type {
  Attachment,
  AttachmentKind,
  Message,
  MessageStatus,
  Role,
  SentContext,
} from '@/features/chat/types';
import { logger } from '@/lib/logger';
import { getDb, persistenceAvailable } from '../sqlite';

type Row = {
  id: string;
  thread_id: string;
  role: Role;
  text: string;
  created_at: number;
  status: MessageStatus;
  model: string | null;
  context: string | null;
};

type AttachmentRow = {
  id: string;
  message_id: string;
  kind: AttachmentKind;
  name: string;
  mime_type: string | null;
  size: number | null;
  width: number | null;
  height: number | null;
  path: string;
  stored: number;
};

const toAttachment = (row: AttachmentRow): Attachment => ({
  id: row.id,
  kind: row.kind,
  name: row.name,
  mimeType: row.mime_type,
  size: row.size,
  width: row.width,
  height: row.height,
  path: row.path,
  stored: row.stored === 1,
});

/**
 * Context is stored as JSON in one column. A row written by a newer build, or
 * a half-written one, must not take the whole thread down with it — a reply
 * the user can read beats a stack trace, so a bad value reads as "unknown".
 */
const parseContext = (raw: string | null): SentContext | null => {
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as SentContext;
  } catch (error) {
    logger.warn('unreadable message context, ignoring', error);
    return null;
  }
};

const toMessage = (row: Row, attachments: Attachment[]): Message => ({
  id: row.id,
  threadId: row.thread_id,
  role: row.role,
  text: row.text,
  attachments,
  createdAt: row.created_at,
  status: row.status,
  model: row.model,
  context: parseContext(row.context),
});

/** Groups attachment rows by the message they belong to, order preserved. */
const groupByMessage = (rows: AttachmentRow[]) => {
  const grouped = new Map<string, Attachment[]>();
  for (const row of rows) {
    const list = grouped.get(row.message_id);
    if (list) list.push(toAttachment(row));
    else grouped.set(row.message_id, [toAttachment(row)]);
  }
  return grouped;
};

export const messageRepo = {
  async listByThread(threadId: string): Promise<Message[]> {
    if (!persistenceAvailable) return [];
    const db = await getDb();
    const rows = await db.getAllAsync<Row>(
      'SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC',
      [threadId]
    );
    if (rows.length === 0) return [];

    // One query for the whole thread rather than one per message.
    const attachmentRows = await db.getAllAsync<AttachmentRow>(
      `SELECT a.* FROM attachments a
       JOIN messages m ON m.id = a.message_id
       WHERE m.thread_id = ?
       ORDER BY a.position ASC`,
      [threadId]
    );
    const byMessage = groupByMessage(attachmentRows);

    return rows.map((row) => toMessage(row, byMessage.get(row.id) ?? []));
  },

  /** Every attachment in a thread — used to delete the files it owns. */
  async listAttachmentsByThread(threadId: string): Promise<Attachment[]> {
    if (!persistenceAvailable) return [];
    const db = await getDb();
    const rows = await db.getAllAsync<AttachmentRow>(
      `SELECT a.* FROM attachments a
       JOIN messages m ON m.id = a.message_id
       WHERE m.thread_id = ?`,
      [threadId]
    );
    return rows.map(toAttachment);
  },

  /**
   * Stored attachment paths referenced by messages in any OTHER thread.
   *
   * Branching copies a message's attachment rows, path and all, so two threads
   * can own the same file on disk. Deleting one of them must not delete a file
   * the other still shows.
   */
  async storedPathsOutsideThread(threadId: string): Promise<Set<string>> {
    if (!persistenceAvailable) return new Set();
    const db = await getDb();
    const rows = await db.getAllAsync<{ path: string }>(
      `SELECT DISTINCT a.path FROM attachments a
       JOIN messages m ON m.id = a.message_id
       WHERE m.thread_id != ? AND a.stored = 1`,
      [threadId]
    );
    return new Set(rows.map((row) => row.path));
  },

  async upsert(message: Message): Promise<void> {
    if (!persistenceAvailable) return;
    const db = await getDb();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO messages
           (id, thread_id, role, text, created_at, status, model, context)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           text = excluded.text,
           status = excluded.status,
           model = excluded.model,
           context = excluded.context`,
        [
          message.id,
          message.threadId,
          message.role,
          message.text,
          message.createdAt,
          message.status,
          message.model,
          message.context === null ? null : JSON.stringify(message.context),
        ]
      );

      // Rewritten wholesale: a message's attachments are fixed once sent, and
      // this keeps the streaming re-upserts of an assistant turn from piling
      // duplicates up.
      await db.runAsync('DELETE FROM attachments WHERE message_id = ?', [message.id]);

      for (const [position, attachment] of message.attachments.entries()) {
        await db.runAsync(
          `INSERT INTO attachments
             (id, message_id, kind, name, mime_type, size, width, height, path, stored, position)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            attachment.id,
            message.id,
            attachment.kind,
            attachment.name,
            attachment.mimeType,
            attachment.size,
            attachment.width,
            attachment.height,
            attachment.path,
            attachment.stored ? 1 : 0,
            position,
          ]
        );
      }
    });
  },

  async remove(id: string): Promise<void> {
    if (!persistenceAvailable) return;
    const db = await getDb();
    // Attachment rows cascade; their files are handled by the caller, because
    // a retry deliberately hands the same files to the replacement message.
    await db.runAsync('DELETE FROM messages WHERE id = ?', [id]);
  },
};
