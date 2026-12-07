import React from 'react';
import { View } from 'react-native';

import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';

export function SectionHeader({ title }: { title: string }) {
  const { space } = useTheme();
  return (
    <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xs }}>
      <Text variant="caption" tone="faint" style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
        {title}
      </Text>
    </View>
  );
}
