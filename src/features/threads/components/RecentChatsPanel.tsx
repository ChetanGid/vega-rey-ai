import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/config/constants';
import { Divider } from '@/ui/Divider';
import { Text } from '@/ui/Text';
import { ChevronRightIcon, FolderIcon, PlusIcon, SettingsIcon, VegaMarkIcon } from '@/ui/icons';
import { useProjectStore } from '@/store/projectStore';
import { useTheme } from '@/theme/useTheme';
import { useThreadActions } from '../hooks/useThreadActions';
import { useThreadList } from '../hooks/useThreadList';
import type { ThreadListRow } from '../utils/groupThreadsByDate';
import { SectionHeader } from './SectionHeader';
import { ThreadRow } from './ThreadRow';
import { ThreadSearchBar } from './ThreadSearchBar';

type Props = {
  activeThreadId: string | null;
  onNavigate: () => void;
};

/** Drawer contents: new chat, search, date-grouped recents, settings footer. */
export function RecentChatsPanel({ activeThreadId, onNavigate }: Props) {
  const { colors, radius, space } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { rows, isFiltered, total } = useThreadList();
  const projectCount = useProjectStore((state) => state.projects.length);
  const { open, startNew, showRowMenu } = useThreadActions();

  const renderItem = useCallback(
    ({ item }: { item: ThreadListRow }) => {
      if (item.kind === 'header') return <SectionHeader title={item.title} />;
      return (
        <ThreadRow
          thread={item.thread}
          active={item.thread.id === activeThreadId}
          depth={item.depth}
          onPress={() => {
            open(item.thread.id);
            onNavigate();
          }}
          onLongPress={() => showRowMenu(item.thread)}
        />
      );
    },
    [activeThreadId, onNavigate, open, showRowMenu]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
        }}
      >
        <VegaMarkIcon size={18} color={colors.accent} />
        <Text variant="title">{APP_NAME}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Start a new chat"
        onPress={() => {
          startNew();
          onNavigate();
        }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          marginHorizontal: space.md,
          marginBottom: space.md,
          paddingHorizontal: space.md,
          paddingVertical: space.md,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
        })}
      >
        <PlusIcon size={18} color={colors.text} />
        <Text variant="label">New chat</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          projectCount === 0
            ? 'Projects'
            : `Projects, ${projectCount} ${projectCount === 1 ? 'project' : 'projects'}`
        }
        onPress={() => {
          router.push('/projects');
          onNavigate();
        }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          marginHorizontal: space.md,
          marginBottom: space.md,
          paddingHorizontal: space.md,
          paddingVertical: space.md,
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
        })}
      >
        <FolderIcon size={18} color={colors.textMuted} />
        <Text variant="label" tone="muted" style={{ flex: 1 }}>
          Projects
        </Text>
        {projectCount > 0 ? (
          <Text variant="caption" tone="faint">
            {projectCount}
          </Text>
        ) : null}
        <ChevronRightIcon size={14} color={colors.textFaint} />
      </Pressable>

      {total > 0 ? <ThreadSearchBar /> : null}

      <FlashList
        data={rows}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: space.lg }}
        ListEmptyComponent={
          <View style={{ padding: space.xl, alignItems: 'center' }}>
            <Text variant="caption" tone="faint">
              {isFiltered ? 'No chats match that.' : 'Your chats will appear here.'}
            </Text>
          </View>
        }
      />

      <Divider />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Settings"
        onPress={() => {
          router.push('/settings');
          onNavigate();
        }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingHorizontal: space.lg,
          paddingVertical: space.lg,
          paddingBottom: Math.max(insets.bottom, space.lg),
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <SettingsIcon size={18} color={colors.textMuted} />
        <Text variant="label" tone="muted">
          Settings
        </Text>
      </Pressable>
    </View>
  );
}
