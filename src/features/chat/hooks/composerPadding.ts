/**
 * How much clear space sits under the composer. Pulled out of the animated
 * style so it can be read and tested on its own — it runs on the UI thread,
 * hence the worklet directive, but it is a plain function from JS too.
 */
export function composerBottomPadding(
  keyboardHeight: number,
  safeAreaBottom: number,
  restingPadding: number
): number {
  'worklet';

  // Keyboard up: it already covers the gesture strip, so the inset would only
  // leave the composer floating above the keys.
  if (keyboardHeight > 0) return restingPadding;

  // Keyboard down: the inset clears the system navigation bar, and the resting
  // padding sits ON TOP of it. Taking the greater of the two instead (the first
  // version of this) let the inset swallow the padding whole, so the bar had
  // its usual 8pt above the input and nothing at all below it — the input
  // ended up flush against the Android nav bar.
  return safeAreaBottom + restingPadding;
}
