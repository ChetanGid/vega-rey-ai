import React from 'react';
import { ScrollView, View } from 'react-native';

import { MODELS } from '@/config/models';
import { useSettingsStore } from '@/store/settingsStore';
import { Divider } from '@/ui/Divider';
import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';
import { SettingRow } from '../components/SettingRow';

export function ModelScreen() {
  const { colors, space } = useTheme();
  const model = useSettingsStore((s) => s.model);
  const setModel = useSettingsStore((s) => s.setModel);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: space.md }}>
        {MODELS.map((option) => (
          <View key={option.id}>
            <SettingRow
              label={option.label}
              value={option.id === model ? 'Selected' : undefined}
              onPress={() => setModel(option.id)}
              right={
                <Text variant="caption" tone={option.id === model ? 'accent' : 'faint'}>
                  {option.id === model ? '✓' : option.hint}
                </Text>
              }
            />
            <Divider />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
