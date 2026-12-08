import { READING_SCALE, useSettingsStore } from '@/store/settingsStore';

const scale = () => useSettingsStore.getState().readingScale;

beforeEach(() => {
  useSettingsStore.setState({ readingScale: 1, readingFace: 'serif' });
});

describe('reading size', () => {
  it('grows and shrinks by one step', () => {
    useSettingsStore.getState().nudgeReadingScale(1);
    expect(scale()).toBe(1 + READING_SCALE.step);

    useSettingsStore.getState().nudgeReadingScale(-1);
    expect(scale()).toBe(1);
  });

  it('stops at the largest readable size', () => {
    for (let i = 0; i < 20; i += 1) useSettingsStore.getState().nudgeReadingScale(1);
    expect(scale()).toBe(READING_SCALE.max);
  });

  it('stops at the smallest readable size', () => {
    for (let i = 0; i < 20; i += 1) useSettingsStore.getState().nudgeReadingScale(-1);
    expect(scale()).toBe(READING_SCALE.min);
  });

  it('never stores a float that has drifted', () => {
    // 1 + 0.15 + 0.15 is 1.2999999999999998 in binary floating point, and that
    // is what would be written to storage and shown back.
    for (let i = 0; i < 12; i += 1) useSettingsStore.getState().nudgeReadingScale(1);
    for (let i = 0; i < 12; i += 1) useSettingsStore.getState().nudgeReadingScale(-1);

    expect(scale()).toBe(READING_SCALE.min);
    expect(Number.isInteger(scale() * 100)).toBe(true);
  });
});

describe('reading face', () => {
  it('switches and stays switched', () => {
    useSettingsStore.getState().setReadingFace('sans');
    expect(useSettingsStore.getState().readingFace).toBe('sans');
    useSettingsStore.getState().setReadingFace('serif');
    expect(useSettingsStore.getState().readingFace).toBe('serif');
  });
});
