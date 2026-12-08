import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_MODEL } from '@/config/constants';

export type ThemePreference = 'system' | 'light' | 'dark';

/** Which face reading mode sets a reply in. */
export type ReadingFace = 'serif' | 'sans';

/** Multiplied into the reading type size. Clamped to what stays readable. */
export const READING_SCALE = { min: 0.85, max: 1.6, step: 0.15 } as const;

type SettingsState = {
  themePreference: ThemePreference;
  model: string;
  readingScale: number;
  readingFace: ReadingFace;
  /** Send the next question to two models instead of one. */
  compareModels: boolean;
  /** False until AsyncStorage has been read, so we can hold the splash screen. */
  hydrated: boolean;
  setThemePreference: (preference: ThemePreference) => void;
  setModel: (model: string) => void;
  /** Steps the reading size, clamped. Positive to grow, negative to shrink. */
  nudgeReadingScale: (direction: 1 | -1) => void;
  setReadingFace: (face: ReadingFace) => void;
  toggleCompareModels: () => void;
};

/** Rounded to avoid a stored 1.0000000000000002 from repeated steps. */
const clampScale = (value: number) =>
  Math.round(Math.min(Math.max(value, READING_SCALE.min), READING_SCALE.max) * 100) / 100;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      model: DEFAULT_MODEL,
      readingScale: 1,
      readingFace: 'serif',
      compareModels: false,
      hydrated: false,
      setThemePreference: (themePreference) => set({ themePreference }),
      setModel: (model) => set({ model }),
      nudgeReadingScale: (direction) =>
        set((state) => ({
          readingScale: clampScale(state.readingScale + direction * READING_SCALE.step),
        })),
      setReadingFace: (readingFace) => set({ readingFace }),
      toggleCompareModels: () =>
        set((state) => ({ compareModels: !state.compareModels })),
    }),
    {
      name: 'vegarey.settings',
      storage: createJSONStorage(() => AsyncStorage),
      // `hydrated` is runtime-only — never write it back to storage.
      // compareModels is deliberately not persisted: it costs two requests a
      // message, and nobody should find it still on days later.
      partialize: ({ themePreference, model, readingScale, readingFace }) => ({
        themePreference,
        model,
        readingScale,
        readingFace,
      }),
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
