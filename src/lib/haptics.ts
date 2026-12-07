import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Haptics are best-effort: never let a missing motor break an interaction. */
const safe = (fn: () => Promise<unknown>) => {
  if (Platform.OS === 'web') return;
  void fn().catch(() => {});
};

export const haptics = {
  tap: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  send: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  done: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warn: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
