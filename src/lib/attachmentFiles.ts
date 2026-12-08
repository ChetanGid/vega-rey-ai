import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import type { Attachment } from '@/features/chat/types';
import { logger } from './logger';

/**
 * expo-file-system is native-only, so on the web preview attachments keep the
 * picker's own URI and live exactly as long as the page does. Same bargain as
 * SQLite in db/sqlite.ts: the UI works, nothing survives a reload.
 */
export const fileStorageAvailable = Platform.OS !== 'web';

const DIR_NAME = 'attachments';

const attachmentsDir = () => new Directory(Paths.document, DIR_NAME);

/** The URI to read an attachment from in this process. Never persisted. */
export function attachmentUri(attachment: Attachment): string {
  if (!attachment.stored) return attachment.path;
  return new File(attachmentsDir(), attachment.path).uri;
}

/** A name safe to put on disk, keeping the extension so previews still work. */
export function safeFileName(id: string, original: string): string {
  const cleaned = original
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^[._]+/, '')
    .slice(-60);
  return cleaned ? `${id}-${cleaned}` : id;
}

/**
 * Copies a just-picked file out of the OS cache into the app's own directory.
 * Both pickers hand back cache URIs, and the system deletes those whenever it
 * wants the space back — a chat reopened next week would show broken
 * thumbnails. Falls back to the cache URI if the copy fails: the attachment
 * then works for this session only, which still beats dropping the file.
 */
export async function storeAttachmentFile(
  sourceUri: string,
  fileName: string
): Promise<{ path: string; stored: boolean }> {
  if (!fileStorageAvailable) return { path: sourceUri, stored: false };

  try {
    const directory = attachmentsDir();
    directory.create({ intermediates: true, idempotent: true });
    await new File(sourceUri).copy(new File(directory, fileName));
    return { path: fileName, stored: true };
  } catch (error) {
    logger.error('attachment copy failed', error);
    return { path: sourceUri, stored: false };
  }
}

/**
 * Of a thread's own attachments, the ones whose file nothing else points at.
 *
 * Branching copies attachment rows and keeps the path, so two threads can own
 * the same bytes. Deleting one of them must leave the file where the other can
 * still find it, or a branch deleted months later takes the original's photos
 * with it.
 */
export function unsharedAttachments(
  own: Attachment[],
  pathsUsedElsewhere: ReadonlySet<string>
): Attachment[] {
  return own.filter((attachment) => !pathsUsedElsewhere.has(attachment.path));
}

/**
 * Deletes the app's copy. Only for attachments the app owns and that no message
 * refers to any more — dropped from the composer, or belonging to a deleted
 * thread. Clearing the composer after a successful send must NOT come here: the
 * sent message now owns those files.
 */
export function deleteAttachmentFiles(attachments: Attachment[]): void {
  if (!fileStorageAvailable) return;

  for (const attachment of attachments) {
    if (!attachment.stored) continue;
    try {
      const file = new File(attachmentsDir(), attachment.path);
      if (file.exists) file.delete();
    } catch (error) {
      // Not worth surfacing: the row is already gone, this only leaks bytes.
      logger.error('attachment delete failed', error);
    }
  }
}
