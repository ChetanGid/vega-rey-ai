import { POPOVER, popoverPosition } from '@/ui/popoverPosition';

const SCREEN = { screenWidth: 400, screenHeight: 900, fallbackBottom: 96 };

/** A + button 36pt wide near the left edge of the composer, 820pt down. */
const anchor = (x: number) => ({ x, y: 820, width: 36, height: 36 });

describe('popoverPosition', () => {
  it('sits above the button, not over it', () => {
    const { bottom } = popoverPosition({ anchor: anchor(20), ...SCREEN });

    // 900 - 820 = 80pt of screen below the button's top edge.
    expect(bottom).toBe(80 + POPOVER.gap - POPOVER.tail / 2);
  });

  it('points its tail at the centre of the button', () => {
    const { left, tailLeft } = popoverPosition({ anchor: anchor(20), ...SCREEN });

    // Button centre is 20 + 18 = 38; the tail's own centre should land there.
    expect(left + (tailLeft ?? 0) + POPOVER.tail / 2).toBe(38);
  });

  it('points at the real + button, which sits close to the screen edge', () => {
    // The composer pads 12, the input row another 4, and the button is 36 wide:
    // centre 34. This is the case the first cut of the geometry got wrong — the
    // corner clamp won every time, so the card pointed past the button.
    const button = { x: 16, y: 820, width: 36, height: 36 };
    const { left, tailLeft } = popoverPosition({ anchor: button, ...SCREEN });

    expect(left + (tailLeft ?? 0) + POPOVER.tail / 2).toBe(34);
  });

  it('pulls back from the left edge rather than hanging off it', () => {
    const { left } = popoverPosition({ anchor: anchor(0), ...SCREEN });
    expect(left).toBe(POPOVER.edge);
  });

  it('pulls back from the right edge too', () => {
    const { left } = popoverPosition({ anchor: anchor(380), ...SCREEN });
    expect(left).toBe(SCREEN.screenWidth - POPOVER.width - POPOVER.edge);
    expect(left + POPOVER.width).toBeLessThanOrEqual(SCREEN.screenWidth - POPOVER.edge);
  });

  it('keeps the tail on the card when the card has been pushed aside', () => {
    // Anchored hard right, the card moves but the tail must stay within it,
    // clear of the rounded corners.
    const { tailLeft } = popoverPosition({ anchor: anchor(380), ...SCREEN });

    expect(tailLeft).not.toBeNull();
    expect(tailLeft as number).toBeGreaterThanOrEqual(POPOVER.tailInset);
    expect((tailLeft as number) + POPOVER.tail).toBeLessThanOrEqual(
      POPOVER.width - POPOVER.tailInset
    );
  });

  it('falls back to the corner with no tail when the button was never measured', () => {
    const { left, bottom, tailLeft } = popoverPosition({ anchor: null, ...SCREEN });

    expect(left).toBe(POPOVER.edge);
    expect(bottom).toBe(SCREEN.fallbackBottom);
    // Nothing to point at, so no tail pointing nowhere.
    expect(tailLeft).toBeNull();
  });
});
