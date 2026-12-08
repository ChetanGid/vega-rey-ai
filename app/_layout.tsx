import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initStorage } from '@/db/sqlite';
import { logger } from '@/lib/logger';
import { useProjectStore } from '@/store/projectStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useThreadStore } from '@/store/threadStore';
import { fontAssets } from '@/theme/fontAssets';
import { fonts } from '@/theme/tokens';
import { ThemeProvider, useTheme } from '@/theme/useTheme';

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const settingsHydrated = useSettingsStore((state) => state.hydrated);
  const hydrateThreads = useThreadStore((state) => state.hydrate);
  const hydrateProjects = useProjectStore((state) => state.hydrate);

  const [fontsLoaded, fontError] = useFonts(fontAssets);

  useEffect(() => {
    (async () => {
      try {
        await initStorage();
        await Promise.all([hydrateThreads(), hydrateProjects()]);
      } catch (error) {
        logger.error('startup failed', error);
      } finally {
        setDbReady(true);
      }
    })();
  }, [hydrateProjects, hydrateThreads]);

  useEffect(() => {
    if (fontError) logger.error('font load failed', fontError);
  }, [fontError]);

  /**
   * `|| fontError` on purpose. A font that fails to load is a cosmetic problem —
   * React Native falls back to the platform serif — and holding the splash
   * screen forever over one would turn it into a broken app.
   */
  const fontsSettled = fontsLoaded || fontError !== null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ThemedRoot ready={dbReady && settingsHydrated && fontsSettled} />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Inside ThemeProvider so the navigator and status bar can read the resolved scheme. */
function ThemedRoot({ ready }: { ready: boolean }) {
  const { colors, scheme } = useTheme();

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          // No fontWeight beside fontFamily: Android ignores the weight on a
          // custom family and renders the regular cut, so the cut is the weight.
          headerTitleStyle: { fontFamily: fonts.serifMedium, fontSize: 19 },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
        {/*
          The list screens are projects.tsx / prompts.tsx rather than
          projects/index.tsx, because the route-type generator that runs under
          expo-router's testing library does not collapse an `index` that sits
          beside a dynamic sibling, while the dev server's does — so the two
          disagreed on whether the href was "/projects" or "/projects/index".
          A plain file leaves nothing to disagree about.
        */}
        <Stack.Screen name="projects" options={{ title: 'Projects' }} />
        <Stack.Screen name="prompts" options={{ title: 'Saved prompts' }} />
        <Stack.Screen name="prompts/[promptId]" options={{ title: 'Prompt' }} />
        <Stack.Screen name="projects/[projectId]" options={{ title: 'Project' }} />
        <Stack.Screen name="share" options={{ title: 'Ask about this' }} />
        <Stack.Screen name="settings/index" options={{ title: 'Settings' }} />
        <Stack.Screen name="settings/model" options={{ title: 'Model' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
      </Stack>
    </>
  );
}
