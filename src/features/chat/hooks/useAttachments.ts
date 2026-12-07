import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';

import { ATTACHMENTS } from '@/config/constants';
import type { Attachment, AttachmentKind } from '@/features/chat/types';
import {
  deleteAttachmentFiles,
  safeFileName,
  storeAttachmentFile,
} from '@/lib/attachmentFiles';
import { formatBytes } from '@/lib/formatBytes';
import { createId } from '@/lib/id';
import { logger } from '@/lib/logger';

/** What both pickers get normalised to before becoming an Attachment. */
type Picked = {
  kind: AttachmentKind;
  uri: string;
  name: string;
  mimeType: string | null;
  size: number | null;
  width: number | null;
  height: number | null;
};

const fromImageAsset = (asset: ImagePicker.ImagePickerAsset): Picked => ({
  kind: 'image',
  uri: asset.uri,
  name: asset.fileName ?? 'image.jpg',
  mimeType: asset.mimeType ?? null,
  size: asset.fileSize ?? null,
  // The picker reports 0 rather than null when it does not know.
  width: asset.width || null,
  height: asset.height || null,
});

const fromDocumentAsset = (asset: DocumentPicker.DocumentPickerAsset): Picked => ({
  // Pick an image through the file browser and it should still look like one.
  kind: asset.mimeType?.startsWith('image/') ? 'image' : 'file',
  uri: asset.uri,
  name: asset.name,
  mimeType: asset.mimeType ?? null,
  size: asset.size ?? null,
  width: null,
  height: null,
});

/**
 * Attachments staged in the composer, and the three ways to add them.
 *
 * Files are copied into app storage as they are picked, not at send time, so
 * what the chip shows is already something the app owns.
 */
export function useAttachments() {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const dismissError = useCallback(() => setError(null), []);

  const absorb = useCallback(
    async (picked: Picked[]) => {
      if (picked.length === 0) return;

      const room = ATTACHMENTS.maxCount - attachments.length;
      if (room <= 0) {
        setError(`You can attach up to ${ATTACHMENTS.maxCount} items.`);
        return;
      }

      const withinSize = picked.filter(
        (item) => item.size === null || item.size <= ATTACHMENTS.maxBytes
      );
      const oversize = picked.length - withinSize.length;
      const accepted = withinSize.slice(0, room);

      const stored = await Promise.all(
        accepted.map(async (item): Promise<Attachment> => {
          const id = createId('att');
          const { path, stored: isStored } = await storeAttachmentFile(
            item.uri,
            safeFileName(id, item.name)
          );
          return {
            id,
            kind: item.kind,
            name: item.name,
            mimeType: item.mimeType,
            size: item.size,
            width: item.width,
            height: item.height,
            path,
            stored: isStored,
          };
        })
      );

      if (stored.length > 0) setAttachments((current) => [...current, ...stored]);

      if (oversize > 0) {
        setError(
          `${oversize === 1 ? 'One file is' : `${oversize} files are`} over ${formatBytes(
            ATTACHMENTS.maxBytes
          )} and was left out.`
        );
      } else if (accepted.length < withinSize.length) {
        setError(`Only ${ATTACHMENTS.maxCount} attachments fit in one message.`);
      }
    },
    [attachments.length]
  );

  const pickImages = useCallback(async () => {
    setError(null);
    try {
      // No permission request needed to read the library on either platform.
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: Math.max(1, ATTACHMENTS.maxCount - attachments.length),
        quality: 0.9,
      });
      if (result.canceled) return;
      await absorb(result.assets.map(fromImageAsset));
    } catch (failure) {
      logger.error('photo pick failed', failure);
      setError('Could not open your photos.');
    }
  }, [absorb, attachments.length]);

  const takePhoto = useCallback(async () => {
    setError(null);
    try {
      // The camera, unlike the library, always needs permission.
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError('Camera access is off. You can turn it on in Settings.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ quality: 0.9 });
      if (result.canceled) return;
      await absorb(result.assets.map(fromImageAsset));
    } catch (failure) {
      logger.error('camera failed', failure);
      setError('Could not open the camera.');
    }
  }, [absorb]);

  const pickFiles = useCallback(async () => {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        multiple: true,
        // Leave on: it puts the file somewhere readable so it can be copied.
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      await absorb(result.assets.map(fromDocumentAsset));
    } catch (failure) {
      logger.error('file pick failed', failure);
      setError('Could not open your files.');
    }
  }, [absorb]);

  /**
   * Taken off the composer by the user, so the copy is now orphaned. The delete
   * stays outside the state updater: React may call an updater more than once,
   * and a reducer that touches the file system is not one.
   */
  const remove = useCallback(
    (id: string) => {
      deleteAttachmentFiles(attachments.filter((attachment) => attachment.id === id));
      setAttachments((current) => current.filter((attachment) => attachment.id !== id));
    },
    [attachments]
  );

  /**
   * Emptied after a send. The files stay on disk — the message that just went
   * out owns them now.
   */
  const clear = useCallback(() => {
    setAttachments([]);
    setError(null);
  }, []);

  return {
    attachments,
    error,
    dismissError,
    pickImages,
    takePhoto,
    pickFiles,
    remove,
    clear,
  };
}
