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

/**
 * No real database under node. jest-expo resolves expo-sqlite to a stub whose
 * NativeDatabase is not constructible, so every repository call would reject
 * and log a stack — drowning real failures in noise. Making the require throw
 * puts the app on the path it already has for a device without the native
 * module: `persistenceAvailable` is false and every repository returns early.
 *
 * __tests__/sqliteUnavailable.test.ts declares the same mock itself, so it
 * still tests the real behaviour rather than depending on this.
 */
jest.mock('expo-sqlite', () => {
  throw new Error("Cannot find native module 'ExpoSQLite'");
});
