import React from 'react';
import { Pressable, View } from 'react-native';

import { modelLabel } from '@/config/models';
import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { comparisonSettled, keepableCandidates, type Comparison } from '../compare';
import { MarkdownBody } from './MarkdownBody';
import { ThinkingDots } from './ThinkingDots';

type Props = {
  comparison: Comparison;
  onKeep: (model: string) => void;
  onDiscard: () => void;
};

/**
 * Two answers to the same question, stacked.
 *
 * Stacked rather than side by side: two columns on a phone are about 170pt
 * wide each, and a reply set at a reading measure in that is a word a line.
 * Vertical costs a scroll and keeps both legible.
 */
export function ComparisonCards({ comparison, onKeep, onDiscard }: Props) {
  const { colors, radius, space } = useTheme();

  const settled = comparisonSettled(comparison);
  const keepable = keepableCandidates(comparison);

  return (
    <View style={{ paddingHorizontal: space.lg, marginBottom: space.xl }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          marginBottom: space.md,
        }}
      >
        <Text variant="eyebrow" tone="faint" style={{ flex: 1 }}>
          {settled ? 'BOTH MODELS ANSWERED' : 'ASKING BOTH MODELS'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={settled ? 'Discard both answers' : 'Stop asking'}
          onPress={onDiscard}
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
        >
          <Text variant="caption" tone="muted">
            {settled ? 'Discard both' : 'Stop'}
          </Text>
        </Pressable>
      </View>

      <View style={{ gap: space.md }}>
        {comparison.candidates.map((candidate) => (
          <View
            key={candidate.model}
            style={{
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
              padding: space.lg,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text variant="eyebrow" tone="faint" style={{ flex: 1 }}>
                {modelLabel(candidate.model).toUpperCase()}
              </Text>
              <Text variant="caption" tone="faint">
                {candidate.elapsedMs === null
                  ? '…'
                  : `${(candidate.elapsedMs / 1000).toFixed(1)}s`}
              </Text>
            </View>

            <View style={{ marginTop: space.md }}>
              {candidate.status === 'error' ? (
                <Text variant="label" tone="danger">
                  {candidate.error ?? 'That one did not answer.'}
                </Text>
              ) : candidate.text ? (
                <MarkdownBody>{candidate.text}</MarkdownBody>
              ) : (
                <ThinkingDots />
              )}
            </View>

            {candidate.status === 'complete' && candidate.text.trim() ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Keep the answer from ${modelLabel(candidate.model)}`}
                onPress={() => onKeep(candidate.model)}
                style={({ pressed }) => ({
                  alignSelf: 'flex-start',
                  marginTop: space.md,
                  paddingHorizontal: space.md,
                  paddingVertical: space.sm - 2,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.accent,
                  backgroundColor: pressed ? colors.accentSoft : 'transparent',
                })}
              >
                <Text variant="label" tone="accent">
                  Keep this one
                </Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>

      <Text variant="caption" tone="faint" style={{ marginTop: space.md }}>
        {keepable.length === 0 && settled
          ? 'Neither answer came back. Nothing has been added to the chat.'
          : 'Whichever you keep stays in the thread. The other is discarded.'}
      </Text>
    </View>
  );
}

/** The question, shown above the cards while it is not yet in the thread. */
export function ComparisonPrompt({ text }: { text: string }) {
  const { colors, radius, space } = useTheme();

  if (!text) return null;

  return (
    <View style={{ alignItems: 'flex-end', paddingHorizontal: space.lg, marginBottom: space.lg }}>
      <View
        style={{
          maxWidth: '84%',
          backgroundColor: colors.userBubble,
          borderRadius: radius.md,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
        }}
      >
        <Text variant="label" style={{ fontWeight: '400' }}>
          {text}
        </Text>
      </View>
    </View>
  );
}
