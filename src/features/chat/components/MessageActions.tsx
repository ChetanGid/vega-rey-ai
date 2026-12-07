import React from 'react';
import { Pressable, View } from 'react-native';

import { copyText } from '@/lib/clipboard';
import { CopyIcon, RetryIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  text: string;
  onRetry?: () => void;
};

/**
 * Quiet row under a finished assistant reply.
 *
 * Glyphs rather than words: a clipboard and a circular arrow are conventional
 * enough to read at a glance, and two small marks sit under a column of serif
 * text without competing with it.
 */
export function MessageActions({ text, onRetry }: Props) {
  const { colors, space } = useTheme();

  return (
    <View style={{ flexDirection: 'row', gap: space.lg, marginTop: space.sm }}>
      <Action label="Copy" onPress={() => void copyText(text)}>
        <CopyIcon size={16} color={colors.textMuted} />
      </Action>
      {onRetry ? (
        <Action label="Try again" onPress={onRetry}>
          <RetryIcon size={16} color={colors.textMuted} />
        </Action>
      ) : null}
    </View>
  );
}

function Action({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const { layout, space } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      // The only thing a screen reader has to go on now that the word is gone.
      accessibilityLabel={label}
      onPress={onPress}
      // The glyph is 16pt; the hit slop is what makes the target thumb-sized.
      hitSlop={layout.hitSlop}
      style={({ pressed }) => ({ paddingVertical: space.xs, opacity: pressed ? 0.45 : 1 })}
    >
      {children}
    </Pressable>
  );
}
