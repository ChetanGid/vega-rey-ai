import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import type { Thread } from '@/features/chat/types';
import { createId } from '@/lib/id';
import { useChatStore } from '@/store/chatStore';
import { useThreadStore } from '@/store/threadStore';

export function useThreadActions() {
  const router = useRouter();
  const removeThread = useThreadStore((state) => state.remove);
  const togglePin = useThreadStore((state) => state.togglePin);
  const dropThread = useChatStore((state) => state.dropThread);

  const open = useCallback(
    (threadId: string) => {
      router.replace({ pathname: '/chat/[threadId]', params: { threadId } });
    },
    [router]
  );

  // A new chat is just a fresh id; the row appears once something is sent.
  const startNew = useCallback(() => open(createId('thr')), [open]);

  const confirmDelete = useCallback(
    (thread: Thread) => {
      Alert.alert('Delete chat', `"${thread.title}" will be removed from this device.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            dropThread(thread.id);
            void removeThread(thread.id);
          },
        },
      ]);
    },
    [dropThread, removeThread]
  );

  /** Long-press menu on a thread row. */
  const showRowMenu = useCallback(
    (thread: Thread) => {
      Alert.alert(thread.title, undefined, [
        {
          text: thread.pinned ? 'Unpin' : 'Pin to top',
          onPress: () => togglePin(thread.id),
        },
        { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(thread) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
    [confirmDelete, togglePin]
  );

  return { open, startNew, confirmDelete, togglePin, showRowMenu };
}
