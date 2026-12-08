import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { env } from '@/config/env';
import { resetDb } from '@/db/sqlite';
import { useChatStore } from '@/store/chatStore';
import { useSettingsStore, type ThemePreference } from '@/store/settingsStore';
import { useThreadStore } from '@/store/threadStore';
import { Divider } from '@/ui/Divider';
import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';
import { SettingRow } from '../components/SettingRow';

const THEME_LABEL: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const NEXT_THEME: Record<ThemePreference, ThemePreference> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
};

export function SettingsScreen() {
  const { colors, space } = useTheme();
  const router = useRouter();

  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);
  const model = useSettingsStore((s) => s.model);

  const hydrate = useThreadStore((s) => s.hydrate);

  const clearEverything = () => {
    Alert.alert('Clear all chats', 'Every chat on this device is deleted. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await resetDb();
          useChatStore.setState({ messages: {}, hydratedThreads: {} });
          await hydrate();
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: space.md }}>
        <SectionLabel>Appearance</SectionLabel>
        <SettingRow
          label="Theme"
          value={THEME_LABEL[themePreference]}
          onPress={() => setThemePreference(NEXT_THEME[themePreference])}
        />
        <Divider />

        <SectionLabel>Prompts</SectionLabel>
        <SettingRow label="Saved prompts" onPress={() => router.push('/prompts')} />
        <Divider />

        <SectionLabel>Model</SectionLabel>
        <SettingRow label="Default model" value={model} onPress={() => router.push('/settings/model')} />
        <Divider />

        <SectionLabel>Data</SectionLabel>
        <SettingRow label="Clear all chats" destructive onPress={clearEverything} />
        <Divider />

        <SectionLabel>About</SectionLabel>
        <SettingRow label="Version" value={Constants.expoConfig?.version ?? '1.0.0'} />
        <SettingRow label="Backend" value={env.mockMode ? 'Mock (local)' : 'Connected'} />
      </View>
    </ScrollView>
  );
}

function SectionLabel({ children }: { children: string }) {
  const { space } = useTheme();
  return (
    <Text
      variant="caption"
      tone="faint"
      style={{
        paddingHorizontal: space.lg,
        paddingTop: space.lg,
        paddingBottom: space.xs,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
      }}
    >
      {children}
    </Text>
  );
}
