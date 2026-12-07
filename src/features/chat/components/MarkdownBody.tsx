import React, { useMemo } from 'react';
import { Platform } from 'react-native';
import Markdown from 'react-native-markdown-display';

import { fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

/**
 * Markdown renderer wired to the theme tokens. Assistant text only.
 *
 * The reply is the one thing on screen that gets read rather than scanned, so
 * it is set in the serif at a reading measure. Emphasis switches the cut of the
 * family instead of setting fontWeight or fontStyle: Android applies neither to
 * a custom family, and would render regular text where bold was asked for.
 */
export function MarkdownBody({ children }: { children: string }) {
  const { colors, radius, space, type } = useTheme();

  const styles = useMemo(
    () => ({
      body: { ...type.reading, color: colors.text },
      paragraph: { marginTop: 0, marginBottom: space.md },
      strong: { fontFamily: fonts.serifSemiBold, color: colors.text },
      em: { fontFamily: fonts.serifItalic },
      heading1: { ...type.title, fontSize: 22, lineHeight: 29, color: colors.text, marginBottom: space.sm },
      heading2: { ...type.title, color: colors.text, marginBottom: space.sm },
      heading3: {
        ...type.title,
        fontSize: 17,
        lineHeight: 23,
        color: colors.text,
        marginBottom: space.xs,
      },
      bullet_list: { marginBottom: space.md },
      ordered_list: { marginBottom: space.md },
      list_item: { marginBottom: space.xs },
      bullet_list_icon: { color: colors.textMuted, marginRight: space.sm },
      ordered_list_icon: { color: colors.textMuted, marginRight: space.sm },
      code_inline: {
        ...type.mono,
        color: colors.text,
        backgroundColor: colors.surfaceAlt,
        borderRadius: radius.sm,
        paddingHorizontal: 5,
        paddingVertical: 1,
        fontFamily: MONO,
      },
      fence: {
        ...type.mono,
        color: colors.text,
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: space.md,
        marginBottom: space.md,
        fontFamily: MONO,
      },
      code_block: {
        ...type.mono,
        color: colors.text,
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: space.md,
        marginBottom: space.md,
        fontFamily: MONO,
      },
      blockquote: {
        backgroundColor: 'transparent',
        borderLeftWidth: 2,
        borderLeftColor: colors.border,
        paddingLeft: space.md,
        marginBottom: space.md,
      },
      link: { color: colors.accent, textDecorationLine: 'none' as const },
      hr: { backgroundColor: colors.border, height: 1, marginVertical: space.lg },
      table: { borderColor: colors.border, borderRadius: radius.sm, marginBottom: space.md },
      // Tables are scanned, not read: the reading size would wrap every cell.
      th: { ...type.reading, fontFamily: fonts.serifSemiBold, fontSize: 15, lineHeight: 22, color: colors.text, padding: space.sm },
      td: { ...type.reading, fontSize: 15, lineHeight: 22, color: colors.text, padding: space.sm },
    }),
    [colors, radius, space, type]
  );

  return <Markdown style={styles}>{children}</Markdown>;
}
