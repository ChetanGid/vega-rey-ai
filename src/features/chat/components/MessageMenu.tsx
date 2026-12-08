import React from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { Popover } from '@/ui/Popover';
import { Text } from '@/ui/Text';
import type { AnchorRect } from '@/ui/popoverPosition';

export type MessageMenuItem = {
  key: string;
  label: string;
  /** One line under the label, for an action whose effect is not obvious. */
  hint?: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  anchor: AnchorRect | null;
  items: MessageMenuItem[];
  onClose: () => void;
};

const WIDTH = 268;
/** Enough for three rows with hints; only decides which side of the message it opens on. */
const ROW = 62;

/** What a long press, or the ⋯ button, opens on one message. */
export function MessageMenu({ visible, anchor, items, onClose }: Props) {
  const { colors, space } = useTheme();

  return (
    <Popover
      visible={visible}
      anchor={anchor}
      onClose={onClose}
      closeLabel="Close message menu"
      width={WIDTH}
      estimatedHeight={items.length * ROW}
    >
      {items.map((item, index) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          accessibilityHint={item.hint}
          onPress={() => {
            onClose();
            item.onPress();
          }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: space.md,
            paddingHorizontal: space.md,
            paddingVertical: space.md,
            backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: colors.border,
          })}
        >
          {item.icon ? <View style={{ paddingTop: 2 }}>{item.icon}</View> : null}
          <View style={{ flex: 1 }}>
            <Text variant="label" tone={item.destructive ? 'danger' : 'default'}>
              {item.label}
            </Text>
            {item.hint ? (
              <Text variant="caption" tone="faint" style={{ marginTop: 2 }}>
                {item.hint}
              </Text>
            ) : null}
          </View>
        </Pressable>
      ))}
    </Popover>
  );
}
