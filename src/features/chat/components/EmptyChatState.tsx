import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { APP_NAME, APP_TAGLINE, STARTER_PROMPTS } from '@/config/constants';
import { Text } from '@/ui/Text';
import { VegaMarkIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

/** Shown in a thread with no messages: mark, one line, three starters. Nothing else. */
export function EmptyChatState({ onPickPrompt }: { onPickPrompt: (prompt: string) => void }) {
  const { colors, radius, space } = useTheme();

  return (
    <ScrollView
      // Centred when there is room, scrollable when the keyboard takes it away,
      // so a starter prompt is never stranded off-screen.
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: space.xl,
        paddingVertical: space.xl,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <VegaMarkIcon size={34} color={colors.accent} />
      <Text variant="display" style={{ marginTop: space.lg }}>
        {APP_NAME}
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: space.xs }}>
        {APP_TAGLINE}
      </Text>

      <View style={{ marginTop: space.xxl, width: '100%', gap: space.sm, maxWidth: 420 }}>
        {STARTER_PROMPTS.map((prompt) => (
          <Pressable
            key={prompt}
            accessibilityRole="button"
            onPress={() => onPickPrompt(prompt)}
            style={({ pressed }) => ({
              paddingVertical: space.md,
              paddingHorizontal: space.lg,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
            })}
          >
            <Text variant="label" tone="muted">
              {prompt}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
