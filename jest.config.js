const preset = require('jest-expo/jest-preset');

/**
 * Packages that ship ESM and are not in jest-expo's default allowlist.
 * They have to be transformed or `require` of them throws under CommonJS.
 */
const ALSO_TRANSFORM = ['@shopify/flash-list', 'react-native-markdown-display'];

/**
 * Extend the preset's negative lookahead instead of replacing the list:
 * transformIgnorePatterns is additive, so a new pattern can only ignore more,
 * never less — and dropping the preset's entries breaks expo-router internals.
 */
const transformIgnorePatterns = preset.transformIgnorePatterns.map((pattern) =>
  pattern.includes('(?!') ? pattern.replace(/\)\)$/, `|${ALSO_TRANSFORM.join('|')}))`) : pattern
);

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // Reanimated 4 ships this resolver so jest loads its web implementations
  // instead of the native worklets runtime, which cannot start under node.
  resolver: 'react-native-reanimated/jest/resolver',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns,
};
