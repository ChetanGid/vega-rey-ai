import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, type TextInput } from 'react-native';

import { findBlanks, nextBlank, parseSlash } from '@/features/prompts/slash';
import { useDraftStore } from '@/store/draftStore';
import { layout } from '@/theme/tokens';

/**
 * Composer text + autogrow height, clamped so the input never eats the thread.
 *
 * Deliberately knows nothing about attachments or sending: whether a message
 * can go out now depends on both the text and what is staged, so that decision
 * belongs to the Composer, which has both.
 */
export function useComposer(threadId?: string) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  /**
   * Seeded from a draft left by whatever navigated here — a share from
   * another app, or a quote. Read in the initialiser, which runs once, so the
   * draft is consumed before the first render rather than arriving as a second
   * one with the cursor already placed.
   */
  const [text, setText] = useState(() =>
    threadId ? (useDraftStore.getState().takeDraft(threadId) ?? '') : ''
  );
  const [height, setHeight] = useState(layout.composerMinHeight);
  const [cursor, setCursor] = useState(0);
  /**
   * Set only to drive a programmatic selection, then cleared on the next
   * keystroke. Holding the selection permanently would fight the user's own
   * caret on every edit.
   */
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);

  const reset = useCallback(() => {
    setText('');
    setHeight(layout.composerMinHeight);
    setCursor(0);
    setSelection(null);
  }, []);

  const change = useCallback((next: string) => {
    setText(next);
    setSelection(null);
  }, []);

  /** Replaces the composer with a saved prompt's body and aims at its first blank. */
  const applyPrompt = useCallback((body: string) => {
    setText(body);
    const first = findBlanks(body)[0];
    if (first) {
      setSelection({ start: first.start, end: first.end });
      setCursor(first.start);
    } else {
      setSelection({ start: body.length, end: body.length });
      setCursor(body.length);
    }
    inputRef.current?.focus();
  }, []);

  /** Selects the next [blank] so typing overwrites it. */
  const fillNextBlank = useCallback(() => {
    const blank = nextBlank(text, cursor);
    if (!blank) return;
    setSelection({ start: blank.start, end: blank.end });
    inputRef.current?.focus();
  }, [cursor, text]);

  const slash = useMemo(() => parseSlash(text), [text]);
  const blanks = useMemo(() => findBlanks(text), [text]);
  const upcomingBlank = useMemo(() => nextBlank(text, cursor), [cursor, text]);

  const onContentSizeChange = useCallback((contentHeight: number) => {
    setHeight(
      Math.min(Math.max(contentHeight, layout.composerMinHeight), layout.composerMaxHeight)
    );
  }, []);

  return {
    inputRef,
    text,
    setText: change,
    height,
    reset,
    onContentSizeChange,
    // react-native-web throws away a controlled `selection`, so the one place
    // it is read is guarded rather than the whole feature being dropped.
    selection: Platform.OS === 'web' ? undefined : (selection ?? undefined),
    onSelectionChange: setCursor,
    applyPrompt,
    fillNextBlank,
    slash,
    blanks,
    upcomingBlank,
  };
}
