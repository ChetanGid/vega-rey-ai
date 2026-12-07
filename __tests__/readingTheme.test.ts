/**
 * Guards for the serif, which fails quietly rather than loudly.
 *
 * Which cuts get loaded is enforced by the type of `fontAssets`, so there is
 * nothing to test there. What a type cannot express is the pairing rule below:
 * a weight set beside a custom family does not throw on Android, it renders the
 * regular cut, so bold text comes out as body text and nobody notices until a
 * screenshot.
 */
import { fonts, type } from '@/theme/tokens';

describe('reading theme', () => {
  it('never pairs a weight or slant with a custom family', () => {
    for (const [name, style] of Object.entries(type) as [string, Record<string, unknown>][]) {
      if (!('fontFamily' in style)) continue;
      expect({ variant: name, fontWeight: style.fontWeight }).toEqual({
        variant: name,
        fontWeight: undefined,
      });
      expect({ variant: name, fontStyle: style.fontStyle }).toEqual({
        variant: name,
        fontStyle: undefined,
      });
    }
  });

  it('sets assistant body copy in the serif at a reading measure', () => {
    expect(type.reading.fontFamily).toBe(fonts.serif);
    // Below ~1.5 the serif's long ascenders start to collide between lines.
    expect(type.reading.lineHeight / type.reading.fontSize).toBeGreaterThanOrEqual(1.5);
  });
});
