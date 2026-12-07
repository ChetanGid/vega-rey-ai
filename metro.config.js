// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite ships a WASM build of SQLite for web. Even though the app never
// opens it there (see src/db/sqlite.ts), the import is statically reachable, so
// Metro has to know .wasm is an asset or the web bundle fails to resolve.
config.resolver.assetExts.push('wasm');

module.exports = config;
