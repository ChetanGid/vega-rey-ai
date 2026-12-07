import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader/600SemiBold';

import { fonts } from './tokens';

/** Every family name the tokens can ask for. */
type Family = (typeof fonts)[keyof typeof fonts];

/**
 * The cuts to load, keyed by the family name styles refer to.
 *
 * Typed as a complete record of `Family` on purpose: adding a cut to `fonts`
 * without adding it here is a type error, rather than Android quietly rendering
 * the regular weight wherever that cut was asked for.
 *
 * Imported one cut at a time, not from the package root. The root index
 * re-exports all fourteen cuts as `require()`d assets, and Metro cannot shake a
 * require out, so importing it ships about 1.7 MB of fonts to render four.
 */
export const fontAssets: Record<Family, number> = {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
};
