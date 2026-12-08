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
type Props = {
  children: string;
  /** Multiplier on the reading size. 1 everywhere except reading mode. */
  scale?: number;
  /**
   * Reading mode can switch to the platform's own face. Only there: a sans
   * reply in the thread would read as a different kind of text altogether.
   */
  face?: 'serif' | 'sans';
};

export function MarkdownBody({ children, scale = 1, face = 'serif' }: Props) {
  const { colors, radius, space, type } = useTheme();

  const styles = useMemo(() => {
    /**
     * Scales a type token. Line height is scaled with the size rather than
     * recomputed, so the measure stays proportional at every step.
     */
    const sized = (token: { fontSize: number; lineHeight: number }) => ({
      fontSize: Math.round(token.fontSize * scale),
      lineHeight: Math.round(token.lineHeight * scale),
    });

    /**
     * In sans, weight and slant come from fontWeight/fontStyle, which the
     * platform face honours. In the serif they have to come from the cut:
     * Android ignores both on a custom family and would render regular text
     * where bold was asked for.
     */
    const reading =
      face === 'sans'
        ? { ...sized(type.reading), fontFamily: undefined }
        : { ...type.reading, ...sized(type.reading) };
    const strongFace =
      face === 'sans'
        ? { fontWeight: '600' as const }
        : { fontFamily: fonts.serifSemiBold };
    const emphasisFace =
      face === 'sans' ? { fontStyle: 'italic' as const } : { fontFamily: fonts.serifItalic };

    /**
     * Headings scale with the body. Left fixed they would end up smaller than
     * the text under them at the largest reading size.
     */
    const heading = (fontSize: number, lineHeight: number) =>
      face === 'sans'
        ? { ...sized({ fontSize, lineHeight }), fontWeight: '600' as const }
        : { ...type.title, ...sized({ fontSize, lineHeight }) };

    return {
      body: { ...reading, color: colors.text },
      paragraph: { marginTop: 0, marginBottom: space.md },
      strong: { ...strongFace, color: colors.text },
      em: emphasisFace,
      heading1: { ...heading(22, 29), color: colors.text, marginBottom: space.sm },
      heading2: {
        ...heading(type.title.fontSize, type.title.lineHeight),
        color: colors.text,
        marginBottom: space.sm,
      },
      heading3: { ...heading(17, 23), color: colors.text, marginBottom: space.xs },
      bullet_list: { marginBottom: space.md },
      ordered_list: { marginBottom: space.md },
      list_item: { marginBottom: space.xs },
      bullet_list_icon: { color: colors.textMuted, marginRight: space.sm },
      ordered_list_icon: { color: colors.textMuted, marginRight: space.sm },
      code_inline: {
        ...type.mono,
        ...sized(type.mono),
        color: colors.text,
        backgroundColor: colors.surfaceAlt,
        borderRadius: radius.sm,
        paddingHorizontal: 5,
        paddingVertical: 1,
        fontFamily: MONO,
      },
      fence: {
        ...type.mono,
        ...sized(type.mono),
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
        ...sized(type.mono),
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
      // Tables are scanned, not read: a reading-size cell would wrap every row.
      th: {
        ...reading,
        ...sized({ fontSize: 15, lineHeight: 22 }),
        ...strongFace,
        color: colors.text,
        padding: space.sm,
      },
      td: {
        ...reading,
        ...sized({ fontSize: 15, lineHeight: 22 }),
        color: colors.text,
        padding: space.sm,
      },
    };
  }, [colors, face, radius, scale, space, type]);

  return <Markdown style={styles}>{children}</Markdown>;
}
