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

  it('stays above its anchor when it fits, even with a height given', () => {
    const { placement, top, bottom } = popoverPosition({
      anchor: anchor(20),
      ...SCREEN,
      estimatedHeight: 200,
    });

    expect(placement).toBe('above');
    expect(top).toBeNull();
    expect(bottom).not.toBeNull();
  });

  it('flips below an anchor too near the top to fit above it', () => {
    // A long-pressed message at the very top of a thread. Without the flip the
    // card would be positioned off the top of the screen and simply not show.
    const message = { x: 16, y: 90, width: 320, height: 120 };
    const { placement, top, bottom, tailLeft } = popoverPosition({
      anchor: message,
      ...SCREEN,
      estimatedHeight: 180,
      topLimit: 48,
    });

    expect(placement).toBe('below');
    expect(bottom).toBeNull();
    expect(top).toBe(90 + 120 + POPOVER.gap - POPOVER.tail / 2);
    // Still pointing at the message it belongs to.
    expect(tailLeft).not.toBeNull();
  });

  it('respects the top limit it is given, not the screen edge', () => {
    const message = { x: 16, y: 220, width: 320, height: 40 };
    const roomy = popoverPosition({ anchor: message, ...SCREEN, estimatedHeight: 180, topLimit: 0 });
    const tight = popoverPosition({ anchor: message, ...SCREEN, estimatedHeight: 180, topLimit: 60 });

    expect(roomy.placement).toBe('above');
    expect(tight.placement).toBe('below');
  });

  it('falls back to the corner with no tail when the button was never measured', () => {
    const { left, bottom, tailLeft } = popoverPosition({ anchor: null, ...SCREEN });

    expect(left).toBe(POPOVER.edge);
    expect(bottom).toBe(SCREEN.fallbackBottom);
    // Nothing to point at, so no tail pointing nowhere.
    expect(tailLeft).toBeNull();
  });
});
