import { useCallback, useEffect, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { useChatStore } from '@/store/chatStore';

const NEAR_BOTTOM_PX = 80;

type ScrollableRef = { scrollToEnd: (options?: { animated?: boolean }) => void };

/**
 * Follows the stream without re-rendering the list: the store subscription
 * fires the scroll imperatively instead of pushing stream text through props.
 */
export function useAutoScroll(threadId: string, messageCount: number) {
  const listRef = useRef<ScrollableRef | null>(null);
  const pinnedToBottom = useRef(true);
  const [showJumpButton, setShowJumpButton] = useState(false);

  const scrollToEnd = useCallback((animated = true) => {
    listRef.current?.scrollToEnd({ animated });
  }, []);

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - (contentOffset.y + layoutMeasurement.height);
    const atBottom = distanceFromBottom <= NEAR_BOTTOM_PX;

    pinnedToBottom.current = atBottom;
    setShowJumpButton((previous) => (previous === !atBottom ? previous : !atBottom));
  }, []);

  // New message added (user send, or reply finalised).
  useEffect(() => {
    if (messageCount > 0) {
      pinnedToBottom.current = true;
      requestAnimationFrame(() => scrollToEnd(false));
    }
  }, [messageCount, scrollToEnd]);

  // Tokens arriving: keep the tail in view only while the user hasn't scrolled away.
  useEffect(() => {
    let frame: number | null = null;
    const unsubscribe = useChatStore.subscribe((state, previous) => {
      if (state.streamText === previous.streamText) return;
      if (state.streaming?.threadId !== threadId) return;
      if (!pinnedToBottom.current) return;

      if (frame !== null) return; // coalesce to one scroll per frame
      frame = requestAnimationFrame(() => {
        frame = null;
        scrollToEnd(false);
      });
    });

    return () => {
      unsubscribe();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [scrollToEnd, threadId]);

  return { listRef, onScroll, showJumpButton, scrollToEnd };
}
