import { composerBottomPadding } from '@/features/chat/hooks/composerPadding';

/** A 3-button Android nav bar, and the composer's usual 8pt of padding. */
const NAV_BAR = 48;
const RESTING = 8;

describe('composerBottomPadding', () => {
  it('clears the navigation bar AND keeps its own padding below the input', () => {
    // The bug this replaces took the greater of the two, giving 48: the inset
    // swallowed the padding, so the input had 8pt above it and sat flush on
    // the nav bar below.
    expect(composerBottomPadding(0, NAV_BAR, RESTING)).toBe(NAV_BAR + RESTING);
    expect(composerBottomPadding(0, NAV_BAR, RESTING)).toBeGreaterThan(NAV_BAR);
  });

  it('balances the input top and bottom once the nav bar is discounted', () => {
    const padding = composerBottomPadding(0, NAV_BAR, RESTING);

    // What the eye reads as the gap under the input is everything below it
    // minus the strip the system paints over. That should match the gap above.
    expect(padding - NAV_BAR).toBe(RESTING);
  });

  it('drops the inset while the keyboard is up, which already covers it', () => {
    expect(composerBottomPadding(320, NAV_BAR, RESTING)).toBe(RESTING);
  });

  it('still leaves padding on a phone that reports no bottom inset', () => {
    expect(composerBottomPadding(0, 0, RESTING)).toBe(RESTING);
  });
});
