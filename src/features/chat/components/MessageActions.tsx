import React, { useRef, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { copyText } from '@/lib/clipboard';
import { CopyIcon, MoreIcon, RetryIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  text: string;
  onRetry?: () => void;
  /**
   * Opens the message menu, measuring `node` so it can point at this reply.
   *
   * The menu hangs off this button rather than off a long press on the text,
   * because the reply's text is selectable — a long press there belongs to the
   * selection, which is its own feature.
   */
  onShowMenu?: (node: ComponentRef<typeof View> | null) => void;
};

/**
 * Quiet row under a finished assistant reply.
 *
 * Glyphs rather than words: a clipboard and a circular arrow are conventional
 * enough to read at a glance, and two small marks sit under a column of serif
 * text without competing with it.
 */
export function MessageActions({ text, onRetry, onShowMenu }: Props) {
  const { colors, space } = useTheme();
  const moreRef = useRef<ComponentRef<typeof View>>(null);

  return (
    <View
      ref={moreRef}
      style={{ flexDirection: 'row', gap: space.lg, marginTop: space.sm }}
    >
      <Action label="Copy" onPress={() => void copyText(text)}>
        <CopyIcon size={16} color={colors.textMuted} />
      </Action>
      {onRetry ? (
        <Action label="Try again" onPress={onRetry}>
          <RetryIcon size={16} color={colors.textMuted} />
        </Action>
      ) : null}
      {onShowMenu ? (
        <Action label="More actions" onPress={() => onShowMenu(moreRef.current)}>
          <MoreIcon size={16} color={colors.textMuted} />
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
