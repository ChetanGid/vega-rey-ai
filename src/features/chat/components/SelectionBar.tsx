import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { CloseIcon } from '@/ui/icons';

export type SelectionAction = { key: string; label: string; instruction: string };

/**
 * The three things worth doing to a sentence, plus a way out.
 *
 * Each one sends the instruction with the quote attached, so the thread still
 * reads correctly a week later — "Explain this" on its own would be a question
 * about nothing.
 */
export const SELECTION_ACTIONS: SelectionAction[] = [
  { key: 'explain', label: 'Explain', instruction: 'Explain this.' },
  { key: 'shorten', label: 'Shorten', instruction: 'Say this in one sentence.' },
  { key: 'rewrite', label: 'Rewrite', instruction: 'Rewrite this more plainly.' },
];

type Props = {
  /** The selected sentence, shown so it is clear what the buttons act on. */
  quote: string;
  onAct: (action: SelectionAction) => void;
  onDismiss: () => void;
};

export function SelectionBar({ quote, onAct, onDismiss }: Props) {
  const { colors, radius, space } = useTheme();

  return (
    <View
      style={{
        marginHorizontal: space.md,
        marginBottom: space.xs,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: space.md,
        paddingTop: space.sm,
        paddingBottom: space.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <Text variant="caption" tone="muted" numberOfLines={2} style={{ flex: 1 }}>
          “{quote}”
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear selection"
          onPress={onDismiss}
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, paddingTop: 1 })}
        >
          <CloseIcon size={15} color={colors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: space.sm, paddingTop: space.sm }}
      >
        {SELECTION_ACTIONS.map((action) => (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityHint={`Sends the quote with: ${action.instruction}`}
            onPress={() => onAct(action)}
            style={({ pressed }) => ({
              paddingHorizontal: space.md,
              paddingVertical: space.sm - 2,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
            })}
          >
            <Text variant="label">{action.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
