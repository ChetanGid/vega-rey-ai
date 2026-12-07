import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_MODEL } from '@/config/constants';

export type ThemePreference = 'system' | 'light' | 'dark';

type SettingsState = {
  themePreference: ThemePreference;
  model: string;
  /** False until AsyncStorage has been read, so we can hold the splash screen. */
  hydrated: boolean;
  setThemePreference: (preference: ThemePreference) => void;
  setModel: (model: string) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      model: DEFAULT_MODEL,
      hydrated: false,
      setThemePreference: (themePreference) => set({ themePreference }),
      setModel: (model) => set({ model }),
    }),
    {
      name: 'vegarey.settings',
      storage: createJSONStorage(() => AsyncStorage),
      // `hydrated` is runtime-only — never write it back to storage.
      partialize: ({ themePreference, model }) => ({ themePreference, model }),
    }
  )
);

useSettingsStore.persist.onFinishHydration(() => {
  useSettingsStore.setState({ hydrated: true });
});

// If storage was already read before this module finished evaluating.
if (useSettingsStore.persist.hasHydrated()) {
  useSettingsStore.setState({ hydrated: true });
}
