import { useCallback, useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

import { layout } from '@/theme/tokens';

/**
 * Composer text + autogrow height, clamped so the input never eats the thread.
 *
 * Deliberately knows nothing about attachments or sending: whether a message
 * can go out now depends on both the text and what is staged, so that decision
 * belongs to the Composer, which has both.
 */
export function useComposer() {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [height, setHeight] = useState(layout.composerMinHeight);

  const reset = useCallback(() => {
    setText('');
    setHeight(layout.composerMinHeight);
  }, []);

  const onContentSizeChange = useCallback((contentHeight: number) => {
    setHeight(
      Math.min(Math.max(contentHeight, layout.composerMinHeight), layout.composerMaxHeight)
    );
  }, []);

  return { inputRef, text, setText, height, reset, onContentSizeChange };
}
