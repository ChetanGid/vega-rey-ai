import React from 'react';
import { View } from 'react-native';

import { IconButton } from '@/ui/IconButton';
import { Text } from '@/ui/Text';
import { ComposeIcon, MenuIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

type Props = {
  title: string;
  onOpenDrawer: () => void;
  onNewChat: () => void;
};

export function ChatHeader({ title, onOpenDrawer, onNewChat }: Props) {
  const { colors, space, layout } = useTheme();

  return (
    <View
      style={{
        height: layout.headerHeight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: space.sm,
        backgroundColor: colors.bg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <IconButton onPress={onOpenDrawer} accessibilityLabel="Open recent chats">
        <MenuIcon size={22} color={colors.text} />
      </IconButton>

      <View style={{ flex: 1, paddingHorizontal: space.xs }}>
        <Text variant="title" numberOfLines={1} style={{ textAlign: 'center' }}>
          {title}
        </Text>
      </View>

      <IconButton onPress={onNewChat} accessibilityLabel="New chat">
        <ComposeIcon size={22} color={colors.text} />
      </IconButton>
    </View>
  );
}
