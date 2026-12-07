import { useCallback, useRef, useState, type ComponentRef } from 'react';
import type { View } from 'react-native';

import type { AnchorRect } from '@/ui/popoverPosition';

/**
 * Measures a control so a popover can point at it.
 *
 * Opening never waits on the measurement: if it does not arrive the popover
 * still opens, anchored to the corner, rather than appearing not to respond.
 */
export function useAnchor() {
  // Under the new architecture a host ref is a ReactNativeElement, not a View.
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((x, y, width, height) => {
      if (Number.isFinite(x) && width > 0) setAnchor({ x, y, width, height });
    });
  }, []);

  return { ref, anchor, measure };
}
