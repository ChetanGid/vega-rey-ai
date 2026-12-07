// AsyncStorage is a native module; its maintainers ship a jest mock for it.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/**
 * Font loading needs the native font module, so under node `useFonts` would
 * never settle and the root layout's readiness gate would hold every screen on
 * a blank view until the test timed out. Report loaded, as a device does.
 */
jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
  isLoaded: () => true,
  loadAsync: async () => {},
}));
