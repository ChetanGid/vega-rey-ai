import React from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { usePromptStore } from '@/store/promptStore';
import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { noFocusRing } from '@/ui/noFocusRing';
import { findBlanks, normaliseName } from '../slash';

export function PromptScreen({ promptId }: { promptId: string }) {
  const { colors, radius, space, type } = useTheme();

  const prompt = usePromptStore((state) =>
    state.prompts.find((candidate) => candidate.id === promptId)
  );
  const update = usePromptStore((state) => state.update);

  if (!prompt) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: space.xl }}>
        <Text variant="body" tone="muted">
          This prompt no longer exists.
        </Text>
      </View>
    );
  }

  const blanks = findBlanks(prompt.body);

  const field = {
    marginTop: space.sm,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  } as const;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}
      keyboardShouldPersistTaps="handled"
    >
      <Text variant="eyebrow" tone="faint">
        COMMAND
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant="title" tone="faint" style={{ marginTop: space.sm }}>
          /
        </Text>
        <TextInput
          value={prompt.name}
          onChangeText={(name) => update(promptId, { name })}
          onBlur={() => update(promptId, { name: normaliseName(prompt.name) || 'prompt' })}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Command name"
          style={[type.title, { flex: 1, padding: 0, marginTop: space.sm }, noFocusRing]}
        />
      </View>
      <Text variant="caption" tone="faint" style={{ marginTop: space.xs }}>
        Lowercase, no spaces. Renamed to stay unique if something already answers to it.
      </Text>

      <Text variant="eyebrow" tone="faint" style={{ marginTop: space.xl }}>
        WHAT IT IS FOR
      </Text>
      <TextInput
        value={prompt.description}
        onChangeText={(description) => update(promptId, { description })}
        placeholder="One line, shown in the slash list"
        placeholderTextColor={colors.textFaint}
        accessibilityLabel="Description"
        style={[type.label, field, noFocusRing]}
      />

      <Text variant="eyebrow" tone="faint" style={{ marginTop: space.xl }}>
        THE PROMPT
      </Text>
      <TextInput
        value={prompt.body}
        onChangeText={(body) => update(promptId, { body })}
        multiline
        textAlignVertical="top"
        placeholder={'Write my standup from these notes.\n\n[paste your notes]'}
        placeholderTextColor={colors.textFaint}
        accessibilityLabel="Prompt text"
        style={[type.reading, field, { minHeight: 160 }, noFocusRing]}
      />

      <Text variant="caption" tone="faint" style={{ marginTop: space.sm }}>
        {blanks.length === 0
          ? 'Put anything you want to fill in later in [square brackets].'
          : `Blanks: ${blanks.map((blank) => blank.label).join(' · ')}`}
      </Text>
    </ScrollView>
  );
}
