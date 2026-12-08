import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createId } from '@/lib/id';
import { useDraftStore } from '@/store/draftStore';
import { useProjectStore } from '@/store/projectStore';
import { useThreadStore } from '@/store/threadStore';
import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { ChevronRightIcon, FolderIcon, PlusIcon } from '@/ui/icons';
import { quoteForComposer, readSharedText } from '../sharedText';

type Props = {
  /** The `text` query parameter, as expo-router gives it. */
  raw: string | string[] | undefined;
};

/**
 * Where text shared in from elsewhere lands.
 *
 * It does not send anything: the quote goes into a composer with the cursor
 * after it, so the question can be typed. Shared text on its own is rarely the
 * question — it is what the question is about.
 */
export function ShareScreen({ raw }: Props) {
  const { colors, radius, space } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const projects = useProjectStore((state) => state.projects);
  const shared = readSharedText(raw);

  const openWith = useCallback(
    (projectId: string | null) => {
      const threadId = createId('thr');
      useDraftStore.getState().setDraft(threadId, quoteForComposer(shared?.text ?? ''));
      if (projectId) useThreadStore.getState().setPendingProject(threadId, projectId);
      router.replace({ pathname: '/chat/[threadId]', params: { threadId } });
    },
    [router, shared?.text]
  );

  if (!shared) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: space.xl }}>
        <Text variant="body" tone="muted">
          Nothing was shared, or it came through empty.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Text variant="eyebrow" tone="faint">
          SHARED TEXT
        </Text>
        <View
          style={{
            marginTop: space.sm,
            padding: space.lg,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <Text variant="reading" style={{ fontSize: 16, lineHeight: 25 }}>
            {shared.text}
          </Text>
        </View>
        {shared.truncated ? (
          <Text variant="caption" tone="faint" style={{ marginTop: space.sm }}>
            Shortened to fit. The rest was not brought across.
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ask in a new chat"
          onPress={() => openWith(null)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            marginTop: space.xl,
            padding: space.lg,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          })}
        >
          <PlusIcon size={18} color={colors.accent} />
          <Text variant="label" style={{ flex: 1 }}>
            Ask in a new chat
          </Text>
          <ChevronRightIcon size={15} color={colors.textFaint} />
        </Pressable>

        {projects.length > 0 ? (
          <>
            <Text variant="eyebrow" tone="faint" style={{ marginTop: space.xl }}>
              OR ADD TO A PROJECT
            </Text>
            <View
              style={{
                marginTop: space.sm,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                overflow: 'hidden',
              }}
            >
              {projects.map((project, index) => (
                <Pressable
                  key={project.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Add to ${project.name}`}
                  onPress={() => openWith(project.id)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.sm,
                    padding: space.lg,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: colors.border,
                    backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
                  })}
                >
                  <FolderIcon size={17} color={colors.textMuted} />
                  <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>
                    {project.name}
                  </Text>
                  <ChevronRightIcon size={15} color={colors.textFaint} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: space.lg,
          paddingTop: space.md,
          paddingBottom: Math.max(insets.bottom, space.lg),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          onPress={() => router.replace('/')}
          style={({ pressed }) => ({ alignItems: 'center', opacity: pressed ? 0.5 : 1 })}
        >
          <Text variant="label" tone="muted">
            Cancel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
