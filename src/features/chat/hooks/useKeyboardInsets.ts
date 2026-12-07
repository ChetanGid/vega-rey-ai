import { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';

import { composerBottomPadding } from './composerPadding';

/**
 * Keeps the composer above the keyboard.
 *
 * Android is edge-to-edge from SDK 54 on, which means the window no longer
 * resizes when the keyboard opens — the system dispatches insets and the app
 * has to consume them. React Native's own KeyboardAvoidingView does not, so the
 * composer ends up behind the keyboard.
 *
 * useAnimatedKeyboard reads the keyboard height on the UI thread, so the lift
 * tracks the keyboard frame-for-frame instead of jumping on a JS event.
 *
 * Note: Reanimated marks this hook deprecated in favour of
 * react-native-keyboard-controller, which is the better long-term answer — but
 * that library ships native code and so cannot run in Expo Go. Swap to it when
 * this app moves to a development build.
 */
export function useKeyboardInsets(safeAreaBottom: number, restingPadding: number) {
  const keyboard = useAnimatedKeyboard();

  /** Shrinks the thread area by exactly the keyboard's height. */
  const containerStyle = useAnimatedStyle(() => ({
    paddingBottom: keyboard.height.value,
  }));

  const composerStyle = useAnimatedStyle(() => ({
    paddingBottom: composerBottomPadding(keyboard.height.value, safeAreaBottom, restingPadding),
  }));

  return { containerStyle, composerStyle };
}
