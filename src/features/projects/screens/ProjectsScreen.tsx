import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useProjectStore } from '@/store/projectStore';
import { useThreadStore } from '@/store/threadStore';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { FolderIcon } from '@/ui/icons';
import { ProjectCard } from '../components/ProjectCard';
import { useProjectActions } from '../hooks/useProjectActions';

export function ProjectsScreen() {
  const { colors, space } = useTheme();
  const insets = useSafeAreaInsets();
  const projects = useProjectStore((state) => state.projects);
  const threads = useThreadStore((state) => state.threads);
  const { open, createAndOpen } = useProjectActions();

  // One pass over the threads rather than a filter per project.
  const counts = useMemo(() => {
    const tally = new Map<string, number>();
    for (const thread of threads) {
      if (thread.projectId) tally.set(thread.projectId, (tally.get(thread.projectId) ?? 0) + 1);
    }
    return tally;
  }, [threads]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: space.md, paddingBottom: space.xl }}>
        {projects.length === 0 ? (
          <View style={{ alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.xxl }}>
            <FolderIcon size={28} color={colors.textFaint} />
            <Text variant="title" style={{ marginTop: space.lg, textAlign: 'center' }}>
              Group chats that share a brief
            </Text>
            <Text
              variant="body"
              tone="muted"
              style={{ marginTop: space.sm, textAlign: 'center' }}
            >
              A project holds instructions every chat inside it starts with — the stack you are
              working in, how terse you want answers, what to never suggest.
            </Text>
          </View>
        ) : (
          projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              chatCount={counts.get(project.id) ?? 0}
              onPress={() => open(project.id)}
            />
          ))
        )}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: space.lg,
          paddingTop: space.md,
          paddingBottom: Math.max(insets.bottom, space.lg),
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.bg,
        }}
      >
        <Button label="New project" onPress={createAndOpen} />
      </View>
    </View>
  );
}
