import { useCallback, useMemo, useState } from 'react';

import type { Segment } from '../selection';

type State = {
  /** Which message is in selection mode. Null when none is. */
  messageId: string | null;
  segment: Segment | null;
};

/**
 * Selection mode: one message at a time, one sentence within it.
 *
 * Kept in the screen rather than the store: nothing outside this screen cares
 * which sentence is highlighted, and it should not survive leaving the chat.
 */
export function useSelectionMode() {
  const [state, setState] = useState<State>({ messageId: null, segment: null });

  const start = useCallback((messageId: string) => {
    setState({ messageId, segment: null });
  }, []);

  const stop = useCallback(() => setState({ messageId: null, segment: null }), []);

  /** Tapping the selected sentence again clears it; tapping another moves it. */
  const choose = useCallback((segment: Segment) => {
    setState((current) => ({
      messageId: current.messageId,
      segment: current.segment?.start === segment.start ? null : segment,
    }));
  }, []);

  return useMemo(
    () => ({
      activeMessageId: state.messageId,
      segment: state.segment,
      start,
      stop,
      choose,
    }),
    [choose, start, state.messageId, state.segment, stop]
  );
}
