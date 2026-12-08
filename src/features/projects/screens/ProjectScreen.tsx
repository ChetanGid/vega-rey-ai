import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Thread } from '@/features/chat/types';
import { useProjectStore } from '@/store/projectStore';
import { useThreadStore } from '@/store/threadStore';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { noFocusRing } from '@/ui/noFocusRing';
import { ChevronRightIcon } from '@/ui/icons';
import { useProjectActions } from '../hooks/useProjectActions';

const timeLabel = (at: number) => {
  const date = new Date(at);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString(undefined, { weekday: 'short' });
};

export function ProjectScreen({ projectId }: { projectId: string }) {
  const { colors, radius, space, type } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const project = useProjectStore((state) =>
    state.projects.find((candidate) => candidate.id === projectId)
  );
  const update = useProjectStore((state) => state.update);
  const threads = useThreadStore((state) => state.threads);
  const { startChatIn, confirmDelete } = useProjectActions();

  const [editing, setEditing] = useState(false);

  const chats = useMemo(
    () => threads.filter((thread) => thread.projectId === projectId),
    [projectId, threads]
  );

  if (!project) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: space.xl }}>
        <Text variant="body" tone="muted">
          This project no longer exists.
        </Text>
      </View>
    );
  }

  const openChat = (thread: Thread) => {
    router.replace({ pathname: '/chat/[threadId]', params: { threadId: thread.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          value={project.name}
          onChangeText={(name) => update(projectId, { name })}
          placeholder="Project name"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Project name"
          style={[type.display, { color: colors.text, padding: 0 }, noFocusRing]}
        />

        <Text variant="eyebrow" tone="faint" style={{ marginTop: space.xl }}>
          EVERY CHAT HERE STARTS WITH
        </Text>

        {editing ? (
          <TextInput
            value={project.instructions}
            onChangeText={(instructions) => update(projectId, { instructions })}
            multiline
            autoFocus
            textAlignVertical="top"
            placeholder="Money is in pence, as integers. Be terse — no preamble."
            placeholderTextColor={colors.textFaint}
            accessibilityLabel="Project instructions"
            onBlur={() => setEditing(false)}
            style={[
              type.reading,
              noFocusRing,
              {
                marginTop: space.sm,
                minHeight: 140,
                color: colors.text,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.accent,
                borderRadius: radius.lg,
                padding: space.lg,
              },
            ]}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit instructions"
            onPress={() => setEditing(true)}
            style={({ pressed }) => ({
              marginTop: space.sm,
              padding: space.lg,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
            })}
          >
            <Text variant="reading" tone={project.instructions ? 'default' : 'faint'}>
              {project.instructions || 'No instructions yet. Tap to write them.'}
            </Text>
            <Text variant="label" tone="accent" style={{ marginTop: space.md }}>
              Edit instructions
            </Text>
          </Pressable>
        )}

        <Text variant="eyebrow" tone="faint" style={{ marginTop: space.xl }}>
          {chats.length === 0
            ? 'NO CHATS YET'
            : `${chats.length} ${chats.length === 1 ? 'CHAT' : 'CHATS'}`}
        </Text>

        <View
          style={{
            marginTop: space.sm,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            overflow: 'hidden',
          }}
        >
          {chats.map((thread, index) => (
            <Pressable
              key={thread.id}
              accessibilityRole="button"
              accessibilityLabel={thread.title}
              onPress={() => openChat(thread)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                padding: space.lg,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.border,
                backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
              })}
            >
              <Text variant="body" style={{ flex: 1 }} numberOfLines={1}>
                {thread.title}
              </Text>
              <Text variant="caption" tone="faint">
                {timeLabel(thread.updatedAt)}
              </Text>
              <ChevronRightIcon size={14} color={colors.textFaint} />
            </Pressable>
          ))}
          {chats.length === 0 ? (
            <View style={{ padding: space.lg }}>
              <Text variant="caption" tone="faint">
                Chats you start from here are filed under this project.
              </Text>
            </View>
          ) : null}
        </View>

        <Text variant="caption" tone="faint" style={{ marginTop: space.lg }}>
          Chats outside a project are unaffected. Moving one in applies the instructions to its
          next message, not the ones already sent.
        </Text>

        <Button
          label="Delete project"
          variant="ghost"
          onPress={() => confirmDelete(project)}
          style={{ marginTop: space.xl }}
        />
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
        <Button label="New chat in this project" onPress={() => startChatIn(projectId)} />
      </View>
    </View>
  );
}
