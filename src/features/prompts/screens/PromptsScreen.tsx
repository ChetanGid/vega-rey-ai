import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePromptStore, type SavedPrompt } from '@/store/promptStore';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { ChevronRightIcon, SlashIcon } from '@/ui/icons';
import { findBlanks } from '../slash';

export function PromptsScreen() {
  const { colors, radius, space } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const prompts = usePromptStore((state) => state.prompts);
  const create = usePromptStore((state) => state.create);
  const remove = usePromptStore((state) => state.remove);

  const open = (id: string) => {
    router.push({ pathname: '/prompts/[promptId]', params: { promptId: id } });
  };

  const confirmDelete = (prompt: SavedPrompt) => {
    Alert.alert('Delete prompt', `/${prompt.name} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(prompt.id) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl }}>
        <Text variant="body" tone="muted">
          Type a slash in the composer to pull one of these in. Anything you write in [square
          brackets] becomes a blank to fill.
        </Text>

        {prompts.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: space.xxl }}>
            <SlashIcon size={24} color={colors.textFaint} />
            <Text variant="body" tone="faint" style={{ marginTop: space.md }}>
              Nothing saved yet.
            </Text>
          </View>
        ) : (
          prompts.map((prompt) => {
            const blanks = findBlanks(prompt.body).length;
            return (
              <Pressable
                key={prompt.id}
                accessibilityRole="button"
                accessibilityLabel={`Edit /${prompt.name}`}
                onPress={() => open(prompt.id)}
                onLongPress={() => confirmDelete(prompt)}
                style={({ pressed }) => ({
                  marginTop: space.md,
                  padding: space.lg,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Text variant="bodyStrong" style={{ flex: 1 }}>
                    /{prompt.name}
                  </Text>
                  <ChevronRightIcon size={15} color={colors.textFaint} />
                </View>
                {prompt.description ? (
                  <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
                    {prompt.description}
                  </Text>
                ) : null}
                <Text variant="caption" tone="faint" style={{ marginTop: space.sm }}>
                  {blanks === 0
                    ? 'No blanks'
                    : `${blanks} ${blanks === 1 ? 'blank' : 'blanks'}`}{' '}
                  · long press to delete
                </Text>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: space.lg,
          paddingTop: space.md,
          paddingBottom: Math.max(insets.bottom, space.lg),
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <Button label="New prompt" onPress={() => open(create().id)} />
      </View>
    </View>
  );
}
