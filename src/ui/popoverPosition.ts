/**
 * Where an anchored popover sits. Separated from the view so it can be tested,
 * and shared by every popover in the composer.
 */

export type AnchorRect = { x: number; y: number; width: number; height: number };

export const POPOVER = {
  /** Default card width; a caller with longer rows passes its own. */
  width: 212,
  /** Clear air between the card and the button it points at. */
  gap: 12,
  tail: 14,
  /**
   * How close the card may come to the edge of the screen. Small on purpose:
   * the + sits about 34pt from the edge, and with a wider margin the tail could
   * never reach it — the corner clamp below would always win and the card would
   * point past the button it belongs to.
   */
  edge: 8,
  /** Keeps the tail clear of the card's rounded corners. */
  tailInset: 14,
  /** Where the tail sits when nothing is crowding the card. */
  preferredTailLeft: 20,
} as const;

export type PopoverPosition = {
  left: number;
  bottom: number;
  /** Null when there is nothing to point at, so the tail is hidden. */
  tailLeft: number | null;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Places the card above the + button, pulled back from either screen edge, with
 * the tail still centred on the button. Without a measurement it sits in the
 * bottom-left corner and drops the tail rather than pointing at nothing.
 */
export function popoverPosition({
  anchor,
  screenWidth,
  screenHeight,
  fallbackBottom,
  width = POPOVER.width,
}: {
  anchor: AnchorRect | null;
  screenWidth: number;
  screenHeight: number;
  fallbackBottom: number;
  width?: number;
}): PopoverPosition {
  if (!anchor) {
    return { left: POPOVER.edge, bottom: fallbackBottom, tailLeft: null };
  }

  const anchorCentre = anchor.x + anchor.width / 2;

  // Offset the card so the tail lands at its preferred spot, which puts the
  // tail's point exactly on the middle of the button.
  const left = clamp(
    anchorCentre - POPOVER.preferredTailLeft - POPOVER.tail / 2,
    POPOVER.edge,
    screenWidth - width - POPOVER.edge
  );

  // Only bites when the card has been pushed off its preferred spot by an edge.
  const tailLeft = clamp(
    anchorCentre - left - POPOVER.tail / 2,
    POPOVER.tailInset,
    width - POPOVER.tailInset - POPOVER.tail
  );

  return {
    left,
    // The card's own paddingBottom holds the tail, so this is the tail's base.
    bottom: screenHeight - anchor.y + POPOVER.gap - POPOVER.tail / 2,
    tailLeft,
  };
}
