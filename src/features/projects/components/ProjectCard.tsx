import React from 'react';
import { Pressable, View } from 'react-native';

import type { Project } from '@/features/chat/types';
import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { ChevronRightIcon, FolderIcon } from '@/ui/icons';

type Props = {
  project: Project;
  chatCount: number;
  onPress: () => void;
};

/** One row in the projects list: name, how many chats, a hint of the instructions. */
export function ProjectCard({ project, chatCount, onPress }: Props) {
  const { colors, radius, space } = useTheme();

  const instructions = project.instructions.replace(/\s+/g, ' ').trim();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${project.name}, ${chatCount} ${chatCount === 1 ? 'chat' : 'chats'}`}
      onPress={onPress}
      style={({ pressed }) => ({
        marginHorizontal: space.lg,
        marginBottom: space.md,
        padding: space.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <FolderIcon size={18} color={colors.accent} />
        <Text variant="title" style={{ flex: 1 }} numberOfLines={1}>
          {project.name}
        </Text>
        <ChevronRightIcon size={16} color={colors.textFaint} />
      </View>

      <Text variant="caption" tone="faint" style={{ marginTop: space.xs }}>
        {chatCount === 0 ? 'No chats yet' : `${chatCount} ${chatCount === 1 ? 'chat' : 'chats'}`}
        {instructions ? '' : ' · no instructions'}
      </Text>

      {instructions ? (
        <Text variant="caption" tone="muted" numberOfLines={2} style={{ marginTop: space.sm }}>
          {instructions}
        </Text>
      ) : null}
    </Pressable>
  );
}
