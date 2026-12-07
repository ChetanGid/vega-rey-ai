/**
 * Design tokens. The single source of truth for every visual value in the app.
 * Nothing below this file should hardcode a colour, radius or duration.
 *
 * Direction: "Reading" — a cool paper ground, deep ink-blue accent, and a serif
 * for anything the user actually reads. The chrome stays sans and quiet so the
 * reply is the loudest thing on screen.
 */

export const palette = {
  light: {
    bg: '#F6F7F8',
    surface: '#FFFFFF',
    surfaceAlt: '#ECEFF2',
    border: '#E1E4E8',
    text: '#15181D',
    textMuted: '#5A6069',
    /** Darker than it looks like it needs to be: #6E747D lands at 4.2:1. */
    textFaint: '#686E77',
    accent: '#1E3A8A',
    accentFg: '#FFFFFF',
    accentSoft: '#E7EBF5',
    userBubble: '#E6EAEF',
    danger: '#B42318',
    overlay: 'rgba(16,20,26,0.32)',
    /** Sits on top of a photo, so it cannot follow the scheme. */
    badge: 'rgba(0,0,0,0.55)',
    badgeFg: '#FFFFFF',
  },
  dark: {
    bg: '#121417',
    surface: '#181B20',
    surfaceAlt: '#232830',
    border: '#2B313A',
    text: '#ECEEF1',
    textMuted: '#A2A9B3',
    textFaint: '#8A919B',
    accent: '#9BB4EC',
    accentFg: '#0F1319',
    accentSoft: '#1C2533',
    userBubble: '#232830',
    danger: '#FF8A80',
    overlay: 'rgba(0,0,0,0.6)',
    badge: 'rgba(0,0,0,0.6)',
    badgeFg: '#FFFFFF',
  },
} as const;

export type ColorScheme = keyof typeof palette;
/** Mapped so light and dark stay interchangeable (literal hex types would not be). */
export type Colors = { [K in keyof typeof palette.light]: string };

/**
 * Newsreader, loaded in app/_layout.tsx. One family per weight, and the serif
 * styles below never set fontWeight: Android ignores a weight on a custom
 * family and silently renders the regular cut instead.
 */
export const fonts = {
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifMedium: 'Newsreader_500Medium',
  serifSemiBold: 'Newsreader_600SemiBold',
} as const;

/** 4pt rhythm. Use these names, not raw numbers. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Tight on purpose: this direction leans on hairlines, not soft corners. */
export const radius = {
  sm: 3,
  md: 5,
  lg: 6,
  xl: 8,
  pill: 999,
} as const;

export const type = {
  /** Serif, for the app's own name and anything being read. */
  display: { fontFamily: fonts.serifMedium, fontSize: 30, lineHeight: 38 },
  title: { fontFamily: fonts.serifMedium, fontSize: 19, lineHeight: 25 },
  reading: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 30 },

  /** Sans, for chrome: controls, labels, the user's own turns. */
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 21, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  mono: { fontSize: 13, lineHeight: 20, fontWeight: '400' },
  /** Small tracked caps, used for the speaker rule above a reply. */
  eyebrow: { fontSize: 10, lineHeight: 14, fontWeight: '600', letterSpacing: 1.6 },
} as const;

export type TypeVariant = keyof typeof type;

/**
 * Motion. Deliberately flatter and quicker than the platform default spring —
 * this is the app's own feel, not iOS's.
 */
export const motion = {
  fast: 140,
  base: 180,
  slow: 260,
} as const;

export const layout: {
  composerMinHeight: number;
  composerMaxHeight: number;
  headerHeight: number;
  hitSlop: { top: number; bottom: number; left: number; right: number };
} = {
  composerMinHeight: 44,
  composerMaxHeight: 140,
  headerHeight: 56,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
};
