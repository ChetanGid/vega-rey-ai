import { Link, Stack } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/useTheme';

export default function NotFound() {
  const { colors, space } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.md,
          backgroundColor: colors.bg,
        }}
      >
        <Text variant="title">That screen doesn&apos;t exist.</Text>
        <Link href="/">
          <Text variant="label" tone="accent">
            Back to chat
          </Text>
        </Link>
      </View>
    </>
  );
}
