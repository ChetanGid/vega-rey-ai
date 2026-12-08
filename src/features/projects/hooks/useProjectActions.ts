import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import type { Project } from '@/features/chat/types';
import { createId } from '@/lib/id';
import { useProjectStore } from '@/store/projectStore';
import { useThreadStore } from '@/store/threadStore';

export function useProjectActions() {
  const router = useRouter();
  const createProject = useProjectStore((state) => state.create);
  const removeProject = useProjectStore((state) => state.remove);
  const clearProject = useThreadStore((state) => state.clearProject);
  const setProject = useThreadStore((state) => state.setProject);

  const open = useCallback(
    (projectId: string) => {
      router.push({ pathname: '/projects/[projectId]', params: { projectId } });
    },
    [router]
  );

  const createAndOpen = useCallback(() => {
    open(createProject().id);
  }, [createProject, open]);

  /** A new chat already filed under the project, before anything is sent. */
  const startChatIn = useCallback(
    (projectId: string) => {
      const threadId = createId('thr');
      // ensureThread runs on the first message and would default projectId to
      // null, so the intent is recorded here and read back there.
      useThreadStore.getState().setPendingProject(threadId, projectId);
      router.replace({ pathname: '/chat/[threadId]', params: { threadId } });
    },
    [router]
  );

  const confirmDelete = useCallback(
    (project: Project) => {
      Alert.alert(
        'Delete project',
        `"${project.name}" and its instructions are removed. Its chats are kept and move back to Recents.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete project',
            style: 'destructive',
            onPress: () => {
              clearProject(project.id);
              void removeProject(project.id);
              router.back();
            },
          },
        ]
      );
    },
    [clearProject, removeProject, router]
  );

  return { open, createAndOpen, startChatIn, confirmDelete, setProject };
}
