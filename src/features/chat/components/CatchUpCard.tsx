import React from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { SparkIcon } from '@/ui/icons';

type Props = {
  bullets: string[];
  /** How many messages the card stands in for. */
  earlier: number;
  onJumpToEnd: () => void;
  onDismiss: () => void;
};

/** What the thread had got to, at the top of it. */
export function CatchUpCard({ bullets, earlier, onJumpToEnd, onDismiss }: Props) {
  const { colors, radius, space } = useTheme();

  return (
    <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
      <View
        style={{
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          padding: space.lg,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <SparkIcon size={14} color={colors.accent} />
          <Text variant="eyebrow" tone="faint">
            WHERE YOU LEFT OFF
          </Text>
        </View>

        <View style={{ gap: space.sm, marginTop: space.md }}>
          {bullets.map((bullet) => (
            <View key={bullet} style={{ flexDirection: 'row', gap: space.sm }}>
              <Text variant="reading" tone="faint" style={{ fontSize: 15 }}>
                ·
              </Text>
              <Text variant="reading" style={{ flex: 1, fontSize: 16, lineHeight: 25 }}>
                {bullet}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: space.lg, marginTop: space.lg }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to the end of this chat"
            onPress={onJumpToEnd}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
          >
            <Text variant="label" tone="accent">
              Jump to the end
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss the summary"
            onPress={onDismiss}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
          >
            <Text variant="label" tone="muted">
              Dismiss
            </Text>
          </Pressable>
        </View>
      </View>

      {earlier > 0 ? (
        <Text variant="caption" tone="faint" style={{ marginTop: space.md }}>
          {earlier} earlier {earlier === 1 ? 'message' : 'messages'}
        </Text>
      ) : null}
    </View>
  );
}

/** The card's place while the summary is still being written, and if it fails. */
export function CatchUpPlaceholder({
  failed,
  onRetry,
  onDismiss,
}: {
  failed: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const { colors, radius, space } = useTheme();

  return (
    <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          padding: space.lg,
        }}
      >
        <SparkIcon size={14} color={failed ? colors.textFaint : colors.accent} />
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {failed ? 'Could not summarise this one.' : 'Working out where you left off…'}
        </Text>
        {failed ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Try summarising again"
              onPress={onRetry}
              style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
            >
              <Text variant="caption" tone="accent">
                Retry
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss the summary"
              onPress={onDismiss}
              style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
            >
              <Text variant="caption" tone="faint">
                Hide
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}
