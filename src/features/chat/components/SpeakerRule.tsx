import React from 'react';
import { View } from 'react-native';

import { APP_NAME } from '@/config/constants';
import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';

/**
 * Tracked caps and a hairline above an assistant turn. It replaces the bubble
 * as the thing that says who is speaking, which is what lets the reply itself
 * run full-bleed.
 *
 * It names the app, not the model. The model is a single global setting, so
 * labelling an old reply with it would attribute that reply to whichever model
 * happens to be selected now — wrong as soon as the setting is changed. Storing
 * the model per message is what would make a model label honest.
 */
export function SpeakerRule() {
  const { colors, space } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md }}
    >
      <Text variant="eyebrow" tone="muted">
        {APP_NAME.toUpperCase()}
      </Text>
      <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
    </View>
  );
}
