import * as Clipboard from 'expo-clipboard';

import { haptics } from './haptics';

export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
  haptics.tap();
}
