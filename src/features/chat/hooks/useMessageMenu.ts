import { useCallback, useState } from 'react';
import type { View } from 'react-native';
import type { ComponentRef } from 'react';

import type { AnchorRect } from '@/ui/popoverPosition';
import type { Message } from '../types';

export type MessageMenuTarget = { message: Message; anchor: AnchorRect | null };

/**
 * Measures a node so the menu can point at it, then hands the rect on.
 *
 * Never blocks: a measurement that does not arrive leaves the anchor null and
 * the menu opens in the corner, which beats a long press that does nothing.
 */
export function measureNode(
  node: ComponentRef<typeof View> | null,
  done: (anchor: AnchorRect | null) => void
): void {
  if (!node) {
    done(null);
    return;
  }
  node.measureInWindow((x, y, width, height) => {
    done(Number.isFinite(x) && width > 0 ? { x, y, width, height } : null);
  });
}

/** Which message's menu is open, and where to point it. */
export function useMessageMenu() {
  const [target, setTarget] = useState<MessageMenuTarget | null>(null);

  const openFor = useCallback((message: Message, anchor: AnchorRect | null) => {
    setTarget({ message, anchor });
  }, []);

  const close = useCallback(() => setTarget(null), []);

  return { target, openFor, close };
}
