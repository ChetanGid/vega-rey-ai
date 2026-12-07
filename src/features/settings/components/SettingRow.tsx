import React from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/ui/Text';
import { ChevronRightIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  right?: React.ReactNode;
};

export function SettingRow({ label, value, onPress, destructive, right }: Props) {
  const { colors, space } = useTheme();

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.lg,
      }}
    >
      <Text variant="body" tone={destructive ? 'danger' : 'default'} style={{ flex: 1 }}>
        {label}
      </Text>
      {value ? (
        <Text variant="label" tone="muted">
          {value}
        </Text>
      ) : null}
      {right ?? (onPress ? <ChevronRightIcon size={16} color={colors.textFaint} /> : null)}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}
    >
      {content}
    </Pressable>
  );
}
