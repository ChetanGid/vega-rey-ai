import type { Attachment } from '@/features/chat/types';

/**
 * A short phrase standing in for attachments where only text would normally go:
 * the thread title, the recents preview, and the screen-reader label for a
 * bubble the user sent without typing anything.
 */
export function describeAttachments(attachments: Attachment[]): string {
  if (attachments.length === 0) return '';
  if (attachments.length === 1) {
    const [only] = attachments;
    return only.kind === 'image' ? 'Photo' : only.name;
  }

  const images = attachments.filter((attachment) => attachment.kind === 'image').length;
  if (images === attachments.length) return `${images} photos`;
  if (images === 0) return `${attachments.length} files`;
  return `${attachments.length} attachments`;
}
