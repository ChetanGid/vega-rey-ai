import { Platform, type TextStyle } from 'react-native';

/**
 * Clears the browser's focus ring from a text field on web.
 *
 * react-native-web resets a textarea's `border` but not its `outline`, so a
 * focused input picks up the black rectangle Chrome draws by default — square
 * corners and all, against a design built on 5pt radii.
 *
 * Safe to drop on a text field specifically: the caret already shows where
 * focus is. It is NOT safe on buttons, which have no caret and nothing else to
 * mark them, so they keep their ring.
 *
 * `outlineWidth: 0` rather than `outlineStyle: 'none'` because React Native's
 * types only admit 'solid' | 'dotted' | 'dashed'. Web-only so that native
 * keyboard focus outlines are left exactly as they are.
 */
export const noFocusRing: TextStyle = Platform.select({
  web: { outlineWidth: 0 },
  default: {},
});
