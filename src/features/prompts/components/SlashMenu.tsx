import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { SavedPrompt } from '@/store/promptStore';
import { useTheme } from '@/theme/useTheme';
import { Popover } from '@/ui/Popover';
import { Text } from '@/ui/Text';
import { PlusIcon, SlashIcon } from '@/ui/icons';
import type { AnchorRect } from '@/ui/popoverPosition';

type Props = {
  visible: boolean;
  anchor: AnchorRect | null;
  /** Already filtered and ranked. */
  prompts: SavedPrompt[];
  /** What was typed after the slash, for the "matching" note. */
  query: string;
  onPick: (prompt: SavedPrompt) => void;
  onManage: () => void;
  onClose: () => void;
};

const WIDTH = 288;
/** Four rows is as tall as it gets before it scrolls. */
const MAX_LIST_HEIGHT = 232;

/** What typing `/` in the composer opens. */
export function SlashMenu({
  visible,
  anchor,
  prompts,
  query,
  onPick,
  onManage,
  onClose,
}: Props) {
  const { colors, space } = useTheme();

  return (
    <Popover
      visible={visible}
      anchor={anchor}
      onClose={onClose}
      closeLabel="Close prompt list"
      width={WIDTH}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingHorizontal: space.md,
          paddingTop: space.md,
          paddingBottom: space.sm,
        }}
      >
        <SlashIcon size={13} color={colors.textFaint} />
        <Text variant="eyebrow" tone="faint" style={{ flex: 1 }}>
          YOUR PROMPTS
        </Text>
        {query ? (
          <Text variant="caption" tone="faint">
            matching “{query}”
          </Text>
        ) : null}
      </View>

      {prompts.length === 0 ? (
        <View style={{ paddingHorizontal: space.md, paddingBottom: space.md }}>
          <Text variant="caption" tone="muted">
            {query ? `Nothing saved under “${query}”.` : 'No saved prompts yet.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ maxHeight: MAX_LIST_HEIGHT }}
          keyboardShouldPersistTaps="handled"
        >
          {prompts.map((prompt) => (
            <Pressable
              key={prompt.id}
              accessibilityRole="button"
              accessibilityLabel={`Use prompt /${prompt.name}`}
              accessibilityHint={prompt.description}
              onPress={() => onPick(prompt)}
              style={({ pressed }) => ({
                paddingHorizontal: space.md,
                paddingVertical: space.md,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
              })}
            >
              <Text variant="bodyStrong" style={{ fontSize: 15 }}>
                /{prompt.name}
              </Text>
              {prompt.description ? (
                <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
                  {prompt.description}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Manage saved prompts"
        onPress={onManage}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingHorizontal: space.md,
          paddingVertical: space.md,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
        })}
      >
        <PlusIcon size={15} color={colors.textMuted} />
        <Text variant="label" tone="muted">
          Save or edit prompts
        </Text>
      </Pressable>
    </Popover>
  );
}
